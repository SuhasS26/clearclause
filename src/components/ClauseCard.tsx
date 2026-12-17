"use client";

import React, { useState } from "react";
import { Check, Copy, MessageSquarePlus, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ClauseFlag, RiskSeverity } from "@/types/contract";

interface ClauseCardProps {
  clause: ClauseFlag;
  onToggleResolved: (clauseId: string) => Promise<void>;
  onSaveNote: (clauseId: string, note: string) => Promise<void>;
}

const SEVERITY_MAP: Record<
  RiskSeverity,
  { label: string; tone: "danger" | "warning" | "info" }
> = {
  high: { label: "High Risk", tone: "danger" },
  medium: { label: "Medium Risk", tone: "warning" },
  low: { label: "Low Risk", tone: "info" },
};

export function ClauseCard({
  clause,
  onToggleResolved,
  onSaveNote,
}: ClauseCardProps) {
  const {
    id,
    title,
    category,
    severity,
    quote,
    impact,
    suggestedRedline,
    resolved,
    userNote,
  } = clause;

  const [copied, setCopied] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteInput, setNoteInput] = useState(userNote || "");
  const [busy, setBusy] = useState(false);

  const sev = SEVERITY_MAP[severity];

  const handleCopyRedline = async () => {
    try {
      await navigator.clipboard.writeText(suggestedRedline);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleToggle = async () => {
    setBusy(true);
    try {
      await onToggleResolved(id);
    } finally {
      setBusy(false);
    }
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSaveNote(id, noteInput);
      setEditingNote(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      className={`p-5 transition ${
        resolved ? "border-emerald-200/80 bg-emerald-50/25" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={sev.tone}>
              <ShieldAlert className="h-3 w-3" />
              {sev.label}
            </Badge>
            <Badge tone="neutral">{category}</Badge>
            {resolved && <Badge tone="success">Resolved</Badge>}
          </div>
          <h3 className="pt-1 text-base font-semibold text-slate-900">
            {title}
          </h3>
        </div>

        <Button
          size="sm"
          variant={resolved ? "secondary" : "primary"}
          loading={busy}
          onClick={handleToggle}
        >
          <Check className="h-3.5 w-3.5" />
          {resolved ? "Reopen Clause" : "Mark Resolved"}
        </Button>
      </div>

      <div className="mt-4 space-y-3">
        <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            Current Contract Wording
          </p>
          <blockquote className="mt-1 text-sm italic leading-relaxed text-slate-800">
            “{quote}”
          </blockquote>
        </div>

        <p className="text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">Why it matters: </span>
          {impact}
        </p>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Suggested Fair Redline
            </p>
            <button
              type="button"
              onClick={handleCopyRedline}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-medium text-emerald-800 shadow-xs ring-1 ring-emerald-200 transition hover:bg-emerald-50"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy Redline
                </>
              )}
            </button>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
            {suggestedRedline}
          </p>
        </div>

        {userNote && !editingNote && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">Your note: </span>
            {userNote}
          </div>
        )}

        {editingNote ? (
          <form onSubmit={handleNoteSubmit} className="space-y-2 pt-1">
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              rows={2}
              placeholder="Record landlord/client response or agreed revision..."
              className="w-full rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f4c5c] focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" loading={busy}>
                Save Note
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingNote(false);
                  setNoteInput(userNote || "");
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEditingNote(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-[#0f4c5c]"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            {userNote ? "Edit negotiation note" : "Add negotiation note"}
          </button>
        )}
      </div>
    </Card>
  );
}
