import type {
  AIAnalysisResult,
  ContractDocument,
  DocumentCategory,
  NegotiationTone,
} from "@/types/contract";

async function handleResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
  } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
}> {
  const res = await fetch("/api/health", { cache: "no-store" });
  return handleResponse(res);
}

export async function fetchDocuments(): Promise<ContractDocument[]> {
  const res = await fetch("/api/documents", { cache: "no-store" });
  const data = await handleResponse<{ documents: ContractDocument[] }>(res);
  return data.documents;
}

export async function fetchDocumentById(id: string): Promise<ContractDocument> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  const data = await handleResponse<{ document: ContractDocument }>(res);
  return data.document;
}

export async function createDocumentApi(
  payload: Omit<ContractDocument, "id" | "createdAt" | "updatedAt">
): Promise<ContractDocument> {
  const res = await fetch("/api/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ document: ContractDocument }>(res);
  return data.document;
}

export async function updateDocumentApi(
  id: string,
  patch: Partial<ContractDocument>
): Promise<ContractDocument> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const data = await handleResponse<{ document: ContractDocument }>(res);
  return data.document;
}

export async function deleteDocumentApi(id: string): Promise<void> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  await handleResponse<{ deleted: boolean }>(res);
}

export async function analyzeContractApi(payload: {
  rawText: string;
  category?: DocumentCategory;
}): Promise<AIAnalysisResult> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ analysis: AIAnalysisResult }>(res);
  return data.analysis;
}

export async function generateNegotiationApi(payload: {
  documentId: string;
  tone: NegotiationTone;
  selectedClauseIds?: string[];
}): Promise<{ draft: string; source: "gemini" | "heuristic" }> {
  const res = await fetch("/api/negotiate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<{ draft: string; source: "gemini" | "heuristic" }>(res);
}
