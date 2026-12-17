"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  FileSearch,
  FilterX,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DocumentCard } from "@/components/DocumentCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useDocuments } from "@/context/DocumentsContext";
import { useToast } from "@/context/ToastContext";
import type {
  ContractDocument,
  DocumentCategory,
  DocumentStatus,
} from "@/types/contract";

const CATEGORY_TABS: Array<{ value: DocumentCategory | "all"; label: string }> = [
  { value: "all", label: "All Types" },
  { value: "lease", label: "Leases" },
  { value: "freelance", label: "Freelance" },
  { value: "saas", label: "SaaS" },
  { value: "employment", label: "Employment" },
  { value: "nda", label: "NDAs" },
];

export default function WorkspaceDashboardPage() {
  const {
    filteredDocuments,
    filters,
    loading,
    error,
    stats,
    geminiConfigured,
    refreshDocuments,
    removeDocument,
    updateFilters,
    resetFilters,
  } = useDocuments();
  const { showToast } = useToast();

  const [pendingDelete, setPendingDelete] = useState<ContractDocument | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await removeDocument(pendingDelete.id);
      showToast(`Removed "${pendingDelete.title}" from workspace.`, "success");
      setPendingDelete(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete document.",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "all" ||
    filters.status !== "all" ||
    filters.riskOnly;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-[#e5e2db] bg-gradient-to-br from-[#0f4c5c] via-[#135d6e] to-[#1b7f79] p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <Badge
              tone="neutral"
              className="border-white/20 bg-white/15 text-white"
            >
              <Sparkles className="h-3 w-3" />
              {geminiConfigured
                ? "Powered by Google Gemini 4 Hydrogen"
                : "Interactive Risk Engine (Demo Mode — Add GEMINI_API_KEY for Live AI)"}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Understand every clause before you sign.
            </h1>
            <p className="text-sm leading-relaxed text-teal-50/90 sm:text-base">
              Renters, freelancers, and small teams lose thousands each year to
              hidden auto-renewals, non-itemized deposits, and uncapped
              liability clauses. Paste any contract to uncover risks, generate
              fair redlines, and draft your negotiation email in seconds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/analyze"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0f4c5c] shadow-sm transition hover:bg-teal-50"
            >
              <Plus className="h-4 w-4" />
              Analyze New Contract
            </Link>
            <Link
              href="/checklist"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/20"
            >
              Signing Checklist
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Metrics Grid */}
      <section
        aria-label="Workspace Summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Agreements Tracked
            </span>
            <FileSearch className="h-4 w-4 text-[#0f4c5c]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {stats.total}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Active leases &amp; contracts
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              High-Risk Documents
            </span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-rose-700">
            {stats.highRiskCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Safety score below 55/100
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Open Flagged Clauses
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-700">
            {stats.unresolvedClauses}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Awaiting negotiation or edit
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Avg Safety Score
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {stats.avgSafetyScore}
            <span className="text-sm font-medium text-slate-400">/100</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Across saved workspace
          </p>
        </Card>
      </section>

      {/* Filters & Search Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map(({ value, label }) => {
              const active = filters.category === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateFilters({ category: value })}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-[#0f4c5c] text-white shadow-xs"
                      : "border border-[#e5e2db] bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilters({ search: e.target.value })}
                placeholder="Search title or counterparty..."
                aria-label="Search agreements"
                className="w-full rounded-xl border border-[#e5e2db] bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f4c5c] focus:outline-none"
              />
            </div>

            <select
              value={filters.status}
              onChange={(e) =>
                updateFilters({
                  status: e.target.value as DocumentStatus | "all",
                })
              }
              aria-label="Filter by status"
              className="rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0f4c5c] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="needs_review">Needs Review</option>
              <option value="negotiating">Negotiating</option>
              <option value="ready_to_sign">Ready to Sign</option>
              <option value="signed">Signed</option>
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={filters.riskOnly}
                onChange={(e) => updateFilters({ riskOnly: e.target.checked })}
                className="h-3.5 w-3.5 rounded accent-[#0f4c5c]"
              />
              High risk only
            </label>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Card className="flex flex-col items-start justify-between gap-3 border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-rose-800">{error}</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void refreshDocuments()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </Card>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="h-64 animate-pulse p-5">
                <div className="h-5 w-32 rounded bg-slate-200" />
                <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
                <div className="mt-2 h-4 w-1/2 rounded bg-slate-100" />
                <div className="mt-6 h-2 w-full rounded bg-slate-200" />
                <div className="mt-6 h-12 w-full rounded bg-slate-100" />
              </Card>
            ))}
          </div>
        ) : filteredDocuments.length === 0 ? (
          <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <FileSearch className="h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No matching agreements found
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {hasActiveFilters
                ? "Try clearing your search or category filters to view all saved contracts."
                : "Paste your first lease, job offer, or freelance contract to run an instant AI risk check."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {hasActiveFilters && (
                <Button variant="secondary" onClick={resetFilters}>
                  <FilterX className="h-4 w-4" />
                  Clear Filters
                </Button>
              )}
              <Link
                href="/analyze"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f4c5c] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b3a47]"
              >
                <Sparkles className="h-4 w-4" />
                Analyze a Contract
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                onDeleteRequest={setPendingDelete}
              />
            ))}
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(pendingDelete)}
        title="Delete Agreement?"
        onClose={() => !deleting && setPendingDelete(null)}
      >
        <p className="text-sm leading-relaxed text-slate-600">
          Are you sure you want to permanently remove{" "}
          <span className="font-semibold text-slate-900">
            {pendingDelete?.title}
          </span>{" "}
          and its saved clause notes? This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            variant="secondary"
            disabled={deleting}
            onClick={() => setPendingDelete(null)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deleting}
            onClick={() => void handleConfirmDelete()}
          >
            Delete Agreement
          </Button>
        </div>
      </Modal>
    </div>
  );
}
