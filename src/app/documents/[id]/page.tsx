"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Mail,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ClauseCard } from "@/components/ClauseCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { RiskMeter } from "@/components/ui/RiskMeter";
import { useDocuments } from "@/context/DocumentsContext";
import { useToast } from "@/context/ToastContext";
import { fetchDocumentById, generateNegotiationApi } from "@/lib/api";
import type {
  ContractDocument,
  DocumentStatus,
  NegotiationTone,
} from "@/types/contract";

type ClauseFilter = "all" | "open" | "high";

export default function DocumentStudioPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const docId = params.id;

  const {
    documents,
    patchDocument,
    toggleClauseResolved,
    saveClauseNote,
  } = useDocuments();
  const { showToast } = useToast();

  const contextDoc = useMemo(
    () => documents.find((d) => d.id === docId) ?? null,
    [documents, docId]
  );

  const [fetchedDoc, setFetchedDoc] = useState<ContractDocument | null>(null);
  const [fetchDone, setFetchDone] = useState<boolean>(false);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const doc = contextDoc ?? fetchedDoc;
  const loadingDoc = !doc && !fetchDone && !notFoundError;

  const [clauseFilter, setClauseFilter] = useState<ClauseFilter>("all");
  const [showRawText, setShowRawText] = useState(false);

  // Negotiation studio state
  const [tone, setTone] = useState<NegotiationTone>("collaborative");
  const [generatingEmail, setGeneratingEmail] = useState(false);
  const [draftOverride, setDraftOverride] = useState<string | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const draftEmail = draftOverride ?? doc?.negotiationDraft ?? "";

  // Edit metadata modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editCounterparty, setEditCounterparty] = useState("");
  const [editValue, setEditValue] = useState("");
  const [editDate, setEditDate] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  useEffect(() => {
    if (contextDoc) return;

    let cancelled = false;
    fetchDocumentById(docId)
      .then((loaded) => {
        if (!cancelled) {
          setFetchedDoc(loaded);
          setNotFoundError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setNotFoundError(
            err instanceof Error ? err.message : "Agreement not found."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setFetchDone(true);
      });

    return () => {
      cancelled = true;
    };
  }, [contextDoc, docId]);

  const visibleClauses = useMemo(() => {
    if (!doc) return [];
    if (clauseFilter === "open") {
      return doc.clauses.filter((c) => !c.resolved);
    }
    if (clauseFilter === "high") {
      return doc.clauses.filter((c) => c.severity === "high");
    }
    return doc.clauses;
  }, [doc, clauseFilter]);

  const handleStatusChange = async (nextStatus: DocumentStatus) => {
    if (!doc) return;
    try {
      const updated = await patchDocument(doc.id, { status: nextStatus });
      setFetchedDoc(updated);
      showToast("Agreement status updated.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update status.",
        "error"
      );
    }
  };

  const handleGenerateEmail = async () => {
    if (!doc) return;
    setGeneratingEmail(true);
    try {
      const res = await generateNegotiationApi({
        documentId: doc.id,
        tone,
      });
      setDraftOverride(res.draft);
      await patchDocument(doc.id, {
        negotiationDraft: res.draft,
        status: doc.status === "needs_review" ? "negotiating" : doc.status,
      });
      showToast(
        res.source === "gemini"
          ? "Negotiation email drafted by Gemini!"
          : "Negotiation email drafted from your open clauses!",
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not generate email.",
        "error"
      );
    } finally {
      setGeneratingEmail(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!draftEmail) return;
    try {
      await navigator.clipboard.writeText(draftEmail);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1800);
      showToast("Negotiation email copied to clipboard.", "info");
    } catch {
      showToast("Copy failed—please copy manually.", "error");
    }
  };

  const openEditModal = () => {
    if (!doc) return;
    setEditTitle(doc.title);
    setEditCounterparty(doc.counterparty);
    setEditValue(doc.monthlyOrTotalValue);
    setEditDate(doc.effectiveDate);
    setEditOpen(true);
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc || editTitle.trim().length < 3) return;
    setSavingMeta(true);
    try {
      const updated = await patchDocument(doc.id, {
        title: editTitle.trim(),
        counterparty: editCounterparty.trim() || doc.counterparty,
        monthlyOrTotalValue: editValue.trim() || "Not specified",
        effectiveDate: editDate || doc.effectiveDate,
      });
      setFetchedDoc(updated);
      setEditOpen(false);
      showToast("Agreement details saved.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save details.",
        "error"
      );
    } finally {
      setSavingMeta(false);
    }
  };

  if (loadingDoc) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (notFoundError || !doc) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-lg font-semibold text-slate-900">
          Agreement Not Found
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {notFoundError || "The requested agreement could not be located."}
        </p>
        <div className="mt-5">
          <Button onClick={() => router.push("/")}>
            <ArrowLeft className="h-4 w-4" />
            Back to Workspace
          </Button>
        </div>
      </Card>
    );
  }

  const openClauseCount = doc.clauses.filter((c) => !c.resolved).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-[#0f4c5c]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workspace
        </Link>
        <Button size="sm" variant="secondary" onClick={openEditModal}>
          <Edit3 className="h-3.5 w-3.5" />
          Edit Details
        </Button>
      </div>

      {/* Document Summary Banner */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  doc.safetyScore < 55
                    ? "danger"
                    : doc.safetyScore < 80
                      ? "warning"
                      : "success"
                }
              >
                {doc.riskLevel}
              </Badge>
              <Badge tone="neutral">{doc.category.toUpperCase()}</Badge>
              <Badge tone="teal">
                {doc.analysisSource === "gemini"
                  ? "Analyzed by Gemini"
                  : "Risk Scanner"}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {doc.title}
            </h1>
            <p className="text-sm text-slate-500">
              Counterparty:{" "}
              <span className="font-medium text-slate-800">
                {doc.counterparty}
              </span>{" "}
              · Value:{" "}
              <span className="font-medium text-slate-800">
                {doc.monthlyOrTotalValue}
              </span>{" "}
              · Effective:{" "}
              <span className="font-medium text-slate-800">
                {doc.effectiveDate}
              </span>
            </p>
            <p className="max-w-3xl pt-1 text-sm leading-relaxed text-slate-700">
              {doc.summary}
            </p>
          </div>

          <div className="w-full shrink-0 space-y-4 rounded-2xl border border-[#e5e2db] bg-[#faf9f6] p-4 lg:w-64">
            <RiskMeter score={doc.safetyScore} />
            <div>
              <label
                htmlFor="doc-status"
                className="mb-1 block text-xs font-medium text-slate-500"
              >
                Review Stage
              </label>
              <select
                id="doc-status"
                value={doc.status}
                onChange={(e) =>
                  void handleStatusChange(e.target.value as DocumentStatus)
                }
                className="w-full rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#0f4c5c] focus:outline-none"
              >
                <option value="needs_review">Needs Review</option>
                <option value="negotiating">Negotiating</option>
                <option value="ready_to_sign">Ready to Sign</option>
                <option value="signed">Signed</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Clause List & Missing Protections */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">
              Clause-by-Clause Review ({openClauseCount} open /{" "}
              {doc.clauses.length} total)
            </h2>
            <div className="flex gap-1.5">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "open", label: "Open Only" },
                  { value: "high", label: "High Risk" },
                ] as const
              ).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setClauseFilter(value)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    clauseFilter === value
                      ? "bg-[#0f4c5c] text-white"
                      : "border border-[#e5e2db] bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {visibleClauses.length === 0 ? (
            <Card className="p-6 text-center text-sm text-slate-500">
              No clauses match this filter.
            </Card>
          ) : (
            <div className="space-y-4">
              {visibleClauses.map((clause) => (
                <ClauseCard
                  key={clause.id}
                  clause={clause}
                  onToggleResolved={(clauseId) =>
                    toggleClauseResolved(doc.id, clauseId)
                  }
                  onSaveNote={(clauseId, note) =>
                    saveClauseNote(doc.id, clauseId, note)
                  }
                />
              ))}
            </div>
          )}

          {doc.missingProtections.length > 0 && (
            <Card className="space-y-3 p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Recommended Clauses Missing From This Draft
              </h3>
              <div className="space-y-2.5">
                {doc.missingProtections.map((mp) => (
                  <div
                    key={mp.id}
                    className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-sm"
                  >
                    <p className="font-semibold text-amber-950">{mp.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-amber-900/85">
                      {mp.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Collapsible Source Text */}
          <Card className="p-5">
            <button
              type="button"
              onClick={() => setShowRawText((prev) => !prev)}
              className="flex w-full items-center justify-between text-sm font-semibold text-slate-800"
            >
              <span>Original Agreement Text</span>
              {showRawText ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showRawText && (
              <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-[#e5e2db] bg-[#faf9f6] p-4 font-sans text-xs leading-relaxed text-slate-700">
                {doc.rawText}
              </pre>
            )}
          </Card>
        </div>

        {/* AI Negotiation Counter-Proposal Studio */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="sticky top-24 space-y-4 p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0f4c5c]/10 text-[#0f4c5c]">
                <Mail className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  AI Negotiation Email Studio
                </h2>
                <p className="text-xs text-slate-500">
                  Turns open clause flags into a polite counter-proposal.
                </p>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">
                Choose Negotiation Tone
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: "collaborative", label: "Collaborative" },
                    { value: "firm", label: "Firm" },
                    { value: "formal", label: "Formal" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTone(item.value)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      tone === item.value
                        ? "border-[#0f4c5c] bg-[#0f4c5c] text-white"
                        : "border-[#e5e2db] bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              className="w-full"
              loading={generatingEmail}
              onClick={() => void handleGenerateEmail()}
            >
              <Sparkles className="h-4 w-4" />
              {draftEmail
                ? "Regenerate Counter-Proposal Email"
                : "Generate Counter-Proposal Email"}
            </Button>

            {draftEmail && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="negotiation-draft"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Editable Email Draft
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleCopyDraft()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#e5e2db] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {copiedDraft ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Draft
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="negotiation-draft"
                  rows={14}
                  value={draftEmail}
                  onChange={(e) => setDraftOverride(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e2db] bg-[#faf9f6] p-3.5 text-xs leading-relaxed text-slate-800 focus:border-[#0f4c5c] focus:outline-none"
                />
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit Metadata Modal */}
      <Modal
        open={editOpen}
        title="Edit Agreement Details"
        onClose={() => !savingMeta && setEditOpen(false)}
      >
        <form onSubmit={handleSaveMetadata} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Document Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-[#e5e2db] px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Counterparty
            </label>
            <input
              type="text"
              required
              value={editCounterparty}
              onChange={(e) => setEditCounterparty(e.target.value)}
              className="w-full rounded-xl border border-[#e5e2db] px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Value
              </label>
              <input
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full rounded-xl border border-[#e5e2db] px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Effective Date
              </label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full rounded-xl border border-[#e5e2db] px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingMeta}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
