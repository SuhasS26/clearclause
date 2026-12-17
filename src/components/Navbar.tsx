"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileCheck2,
  Menu,
  PlusCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useDocuments } from "@/context/DocumentsContext";

const NAV_ITEMS = [
  { href: "/", label: "Workspace", icon: Scale },
  { href: "/analyze", label: "AI Analyzer", icon: Sparkles },
  { href: "/checklist", label: "Signing Checklist", icon: FileCheck2 },
];

export function Navbar() {
  const pathname = usePathname();
  const { geminiConfigured, aiModel } = useDocuments();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e2db] bg-[#faf9f6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f4c5c] text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold">ClearClause</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Plain-English Contract Guard
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[#0f4c5c]/10 text-[#0f4c5c]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <div
            title={
              geminiConfigured
                ? `Connected to Google Gemini (${aiModel})`
                : "Running in offline heuristic mode (add GEMINI_API_KEY in .env.local for live Gemini)"
            }
            className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              geminiConfigured
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                geminiConfigured ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {geminiConfigured ? "Gemini Live" : "Heuristic Demo"}
          </div>

          <Link
            href="/analyze"
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0f4c5c] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b3a47] sm:inline-flex"
          >
            <PlusCircle className="h-3.5 w-3.5 shrink-0" />
            Review Contract
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex rounded-xl border border-[#e5e2db] bg-white p-2 text-slate-700 md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#e5e2db] bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#0f4c5c]/10 text-[#0f4c5c]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
