"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckSquare, ShieldCheck, Square } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useDocuments } from "@/context/DocumentsContext";
import type { DocumentCategory } from "@/types/contract";

interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
}

const CATEGORY_CHECKLISTS: Record<
  DocumentCategory,
  { title: string; items: ChecklistItem[] }
> = {
  lease: {
    title: "Residential Lease Readiness",
    items: [
      {
        id: "lease-1",
        label: "Confirm renewal notice window is ≤ 30 days via email",
        detail:
          "Avoid 60–90 day certified-mail auto-renewal clauses that lock in automatic rent hikes.",
      },
      {
        id: "lease-2",
        label: "Verify security deposit rules require itemized receipts",
        detail:
          "Normal wear and tear (paint touchups, standard carpet wear) should never be deducted.",
      },
      {
        id: "lease-3",
        label: "Check 24-hour advance notice requirement for landlord entry",
        detail:
          "Non-emergency repairs and showings should require written notice and reasonable hours.",
      },
      {
        id: "lease-4",
        label: "Remove blanket landlord negligence waivers",
        detail:
          "Landlords remain responsible for structural safety, habitability, and code compliance.",
      },
    ],
  },
  freelance: {
    title: "Freelance & Contractor MSA Readiness",
    items: [
      {
        id: "free-1",
        label: "Tie IP ownership transfer strictly to full payment",
        detail:
          "Keep pre-existing templates, code libraries, and tools under your ownership.",
      },
      {
        id: "free-2",
        label: "Use milestone billing (Net 15) instead of Net 60/90",
        detail:
          "Add an objective 5-business-day acceptance window so payments cannot be stalled indefinitely.",
      },
      {
        id: "free-3",
        label: "Cap total liability at fees actually received",
        detail:
          "Exclude indirect or consequential damages to protect personal finances.",
      },
      {
        id: "free-4",
        label: "Strike broad post-contract non-compete clauses",
        detail:
          "Confidentiality (NDA) protects the client without barring you from working in your field.",
      },
    ],
  },
  saas: {
    title: "SaaS & Vendor Order Form Readiness",
    items: [
      {
        id: "saas-1",
        label: "Cap renewal price escalations (≤ 5%–7%)",
        detail:
          "Require vendor reminder notice at least 30 days before any auto-renewal deadline.",
      },
      {
        id: "saas-2",
        label: "Confirm uploaded data cannot be used for AI model training",
        detail:
          "Ensure customer/student data remains strictly scoped to delivering the service.",
      },
      {
        id: "saas-3",
        label: "Guarantee a 30-day data export window upon exit",
        detail:
          "Make sure records can be exported in CSV/JSON before account deactivation.",
      },
    ],
  },
  employment: {
    title: "Employment Offer Readiness",
    items: [
      {
        id: "emp-1",
        label: "Verify base salary, bonus criteria, and equity vesting schedule",
        detail:
          "Confirm cliff, acceleration terms, and whether PTO/benefits are explicitly stated.",
      },
      {
        id: "emp-2",
        label: "Review moonlighting & side-project IP carve-outs",
        detail:
          "Personal open-source or off-hours work unrelated to employer business should remain yours.",
      },
    ],
  },
  nda: {
    title: "NDA Readiness",
    items: [
      {
        id: "nda-1",
        label: "Confirm obligations are mutual and time-bounded (2–3 years)",
        detail:
          "Standard exclusions should cover publicly known or independently developed info.",
      },
      {
        id: "nda-2",
        label: "Ensure no hidden non-solicitation or non-compete rider is attached",
        detail:
          "An NDA should govern confidential information only, not future employment.",
      },
    ],
  },
};

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  lease: "Lease",
  freelance: "Freelance",
  saas: "SaaS",
  employment: "Employment",
  nda: "NDA",
};

export default function ChecklistPage() {
  const { documents } = useDocuments();
  const [selectedCategory, setSelectedCategory] =
    useState<DocumentCategory>("lease");
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  const activeChecklist = CATEGORY_CHECKLISTS[selectedCategory];
  const checkedCount = activeChecklist.items.filter(
    (item) => checkedMap[item.id]
  ).length;

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-8">
      <div>
        <Badge tone="teal">
          <ShieldCheck className="h-3 w-3" />
          Pre-Signing Playbook
        </Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Interactive Signing Readiness Checklist
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Verify essential protections by agreement type and review which saved
          documents in your workspace are ready to execute.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Checklist */}
        <Card className="space-y-5 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_CHECKLISTS) as DocumentCategory[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      selectedCategory === cat
                        ? "bg-[#0f4c5c] text-white"
                        : "border border-[#e5e2db] bg-[#faf9f6] text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                )
              )}
            </div>
            <span className="text-xs font-semibold text-[#0f4c5c]">
              {checkedCount}/{activeChecklist.items.length} verified
            </span>
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            {activeChecklist.title}
          </h2>

          <div className="space-y-3">
            {activeChecklist.items.map((item) => {
              const checked = Boolean(checkedMap[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                    checked
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-[#e5e2db] bg-white hover:bg-slate-50"
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        checked
                          ? "text-emerald-950 line-through"
                          : "text-slate-900"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Live Workspace Readiness Comparison */}
        <Card className="space-y-4 p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            Workspace Readiness Snapshot
          </h2>
          <p className="text-xs text-slate-500">
            Live status pulled from your React Context workspace store.
          </p>

          <div className="space-y-3">
            {documents.map((doc) => {
              const openCount = doc.clauses.filter((c) => !c.resolved).length;
              return (
                <Link
                  key={doc.id}
                  href={`/documents/${doc.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e2db] bg-[#faf9f6] p-3.5 transition hover:border-[#0f4c5c]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {doc.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Score {doc.safetyScore}/100 ·{" "}
                      {openCount === 0
                        ? "All clauses resolved"
                        : `${openCount} open clause(s)`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        openCount === 0
                          ? "success"
                          : doc.safetyScore < 55
                            ? "danger"
                            : "warning"
                      }
                    >
                      {openCount === 0 ? "Ready" : "Review"}
                    </Badge>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
