"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createDocumentApi,
  deleteDocumentApi,
  fetchDocuments,
  fetchHealth,
  updateDocumentApi,
} from "@/lib/api";
import type { ContractDocument, DocumentFilters } from "@/types/contract";

interface WorkspaceStats {
  total: number;
  highRiskCount: number;
  unresolvedClauses: number;
  avgSafetyScore: number;
}

interface DocumentsContextValue {
  documents: ContractDocument[];
  filteredDocuments: ContractDocument[];
  filters: DocumentFilters;
  loading: boolean;
  error: string | null;
  geminiConfigured: boolean;
  aiModel: string;
  stats: WorkspaceStats;
  refreshDocuments: () => Promise<void>;
  addDocument: (
    payload: Omit<ContractDocument, "id" | "createdAt" | "updatedAt">
  ) => Promise<ContractDocument>;
  patchDocument: (
    id: string,
    patch: Partial<ContractDocument>
  ) => Promise<ContractDocument>;
  removeDocument: (id: string) => Promise<void>;
  toggleClauseResolved: (docId: string, clauseId: string) => Promise<void>;
  saveClauseNote: (
    docId: string,
    clauseId: string,
    note: string
  ) => Promise<void>;
  updateFilters: (patch: Partial<DocumentFilters>) => void;
  resetFilters: () => void;
}

const DEFAULT_FILTERS: DocumentFilters = {
  search: "",
  category: "all",
  status: "all",
  riskOnly: false,
};

const DocumentsContext = createContext<DocumentsContextValue | undefined>(
  undefined
);

export function DocumentsProvider({ children }: { children: React.ReactNode }) {
  const [documents, setDocuments] = useState<ContractDocument[]>([]);
  const [filters, setFilters] = useState<DocumentFilters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [aiModel, setAiModel] = useState<string>("gemini-4-hydrogen");

  const loadInitialData = useCallback(async () => {
    const [docs, health] = await Promise.all([
      fetchDocuments(),
      fetchHealth().catch(() => ({
        ok: true,
        geminiConfigured: false,
        model: "gemini-4-hydrogen",
      })),
    ]);
    return { docs, health };
  }, []);

  const refreshDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { docs, health } = await loadInitialData();
      setDocuments(docs);
      setGeminiConfigured(health.geminiConfigured);
      setAiModel(health.model);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load agreements from server."
      );
    } finally {
      setLoading(false);
    }
  }, [loadInitialData]);

  useEffect(() => {
    let active = true;
    loadInitialData()
      .then(({ docs, health }) => {
        if (!active) return;
        setDocuments(docs);
        setGeminiConfigured(health.geminiConfigured);
        setAiModel(health.model);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load agreements from server."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadInitialData]);

  const addDocument = useCallback(
    async (
      payload: Omit<ContractDocument, "id" | "createdAt" | "updatedAt">
    ) => {
      const created = await createDocumentApi(payload);
      setDocuments((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const patchDocument = useCallback(
    async (id: string, patch: Partial<ContractDocument>) => {
      const updated = await updateDocumentApi(id, patch);
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      return updated;
    },
    []
  );

  const removeDocument = useCallback(async (id: string) => {
    await deleteDocumentApi(id);
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const toggleClauseResolved = useCallback(
    async (docId: string, clauseId: string) => {
      const target = documents.find((d) => d.id === docId);
      if (!target) return;

      const updatedClauses = target.clauses.map((clause) =>
        clause.id === clauseId
          ? { ...clause, resolved: !clause.resolved }
          : clause
      );
      const unresolvedCount = updatedClauses.filter((c) => !c.resolved).length;
      const nextStatus =
        unresolvedCount === 0 && target.status === "needs_review"
          ? "ready_to_sign"
          : target.status;

      await patchDocument(docId, {
        clauses: updatedClauses,
        status: nextStatus,
      });
    },
    [documents, patchDocument]
  );

  const saveClauseNote = useCallback(
    async (docId: string, clauseId: string, note: string) => {
      const target = documents.find((d) => d.id === docId);
      if (!target) return;

      const updatedClauses = target.clauses.map((clause) =>
        clause.id === clauseId ? { ...clause, userNote: note.trim() } : clause
      );

      await patchDocument(docId, { clauses: updatedClauses });
    },
    [documents, patchDocument]
  );

  const updateFilters = useCallback((patch: Partial<DocumentFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const filteredDocuments = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filters.category !== "all" && doc.category !== filters.category) {
        return false;
      }
      if (filters.status !== "all" && doc.status !== filters.status) {
        return false;
      }
      if (filters.riskOnly && doc.safetyScore >= 60) {
        return false;
      }
      if (query) {
        const haystack =
          `${doc.title} ${doc.counterparty} ${doc.summary} ${doc.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [documents, filters]);

  const stats = useMemo<WorkspaceStats>(() => {
    const total = documents.length;
    const highRiskCount = documents.filter((d) => d.safetyScore < 55).length;
    const unresolvedClauses = documents.reduce(
      (sum, doc) => sum + doc.clauses.filter((c) => !c.resolved).length,
      0
    );
    const avgSafetyScore =
      total > 0
        ? Math.round(
            documents.reduce((sum, doc) => sum + doc.safetyScore, 0) / total
          )
        : 0;
    return {
      total,
      highRiskCount,
      unresolvedClauses,
      avgSafetyScore,
    };
  }, [documents]);

  const value: DocumentsContextValue = {
    documents,
    filteredDocuments,
    filters,
    loading,
    error,
    geminiConfigured,
    aiModel,
    stats,
    refreshDocuments,
    addDocument,
    patchDocument,
    removeDocument,
    toggleClauseResolved,
    saveClauseNote,
    updateFilters,
    resetFilters,
  };

  return (
    <DocumentsContext.Provider value={value}>
      {children}
    </DocumentsContext.Provider>
  );
}

export function useDocuments(): DocumentsContextValue {
  const ctx = useContext(DocumentsContext);
  if (!ctx) {
    throw new Error("useDocuments must be used within a DocumentsProvider");
  }
  return ctx;
}
