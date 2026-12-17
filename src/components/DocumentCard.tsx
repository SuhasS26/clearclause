"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Calendar, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { RiskMeter } from "@/components/ui/RiskMeter";
import type { ContractDocument, DocumentCategory, DocumentStatus } from "@/types/contract";

interface DocumentCardProps {
  document: ContractDocument;
  onDeleteRequest: (doc: ContractDocument) => void;
}

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  lease: "Residential Lease",
  freelance: "Freelance / MSA",
  employment: "Employment",
  saas: "SaaS Vendor",
  nda: "NDA",
};

const STATUS_META: Record<
  DocumentStatus,
  { label: string; tone: "warning" | "info" | "success" | "teal" }
> = {
  needs_review: { label: "Needs Review", tone: "warning" },
  negotiating: { label: "Negotiating", tone: "info" },
  ready_to_sign: { label: "Ready to Sign", tone: "success" },
  signed: { label: "Signed", tone: "teal" },
};

export function DocumentCard({
  document,
  onDeleteRequest,
}: DocumentCardProps) {
  const {
    id,
    title,
    category,
    counterparty,
    effectiveDate,
    monthlyOrTotalValue,
    status,
    safetyScore,
    summary,
    clauses,
  } = document;

  const unresolvedCount = clauses.filter((c) => !c.resolved).length;
  const highCount = clauses.filter(
    (c) => c.severity === "high" && !c.resolved
  ).length;
  const statusMeta = STATUS_META[status];

  return (
    <Card className="flex flex-col justify-between p-5 transition hover:border-slate-300 hover:shadow-md">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">{CATEGORY_LABELS[category]}</Badge>
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          </div>
          <button
            type="button"
            onClick={() => onDeleteRequest(document)}
            aria-label={`Delete ${title}`}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div>
          <Link
            href={`/documents/${id}`}
            className="group inline-block text-lg font-semibold leading-snug text-slate-900 hover:text-[#0f4c5c]"
          >
            {title}
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              {counterparty}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {effectiveDate}
            </span>
            <span className="font-medium text-slate-700">
              {monthlyOrTotalValue}
            </span>
          </div>
        </div>

        <RiskMeter score={safetyScore} compact />

        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {summary}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#efeae2] pt-3.5">
        <div className="flex items-center gap-2 text-xs">
          {unresolvedCount > 0 ? (
            <span className="font-medium text-slate-700">
              {unresolvedCount} open clause{unresolvedCount === 1 ? "" : "s"}
              {highCount > 0 && (
                <span className="ml-1 text-rose-600">({highCount} high)</span>
              )}
            </span>
          ) : (
            <span className="font-medium text-emerald-700">
              All clauses resolved
            </span>
          )}
        </div>

        <Link
          href={`/documents/${id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f4c5c] transition hover:gap-1.5"
        >
          Open Studio
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
