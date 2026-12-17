"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Save,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RiskMeter } from "@/components/ui/RiskMeter";
import { useDocuments } from "@/context/DocumentsContext";
import { useToast } from "@/context/ToastContext";
import { analyzeContractApi } from "@/lib/api";
import { SAMPLE_RAW_TEXTS } from "@/lib/sample-data";
import type { AIAnalysisResult, DocumentCategory } from "@/types/contract";

interface FormFields {
  title: string;
  category: DocumentCategory;
  counterparty: string;
  effectiveDate: string;
  monthlyOrTotalValue: string;
  rawText: string;
}

type FormErrors = Partial<Record<keyof FormFields, string>>;

export default function AnalyzeContractPage() {
  const router = useRouter();
  const { addDocument, geminiConfigured } = useDocuments();
  const { showToast } = useToast();

  const [form, setForm] = useState<FormFields>({
    title: "",
    category: "lease",
    counterparty: "",
    effectiveDate: new Date().toISOString().slice(0, 10),
    monthlyOrTotalValue: "",
    rawText: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);

  const updateField = <K extends keyof FormFields>(
    key: K,
    value: FormFields[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const loadSample = (sampleKey: keyof typeof SAMPLE_RAW_TEXTS) => {
    const sample = SAMPLE_RAW_TEXTS[sampleKey];
    setForm((prev) => ({
      ...prev,
      category: sample.category,
      rawText: sample.text,
    }));
    setErrors({});
    setApiError(null);
    setAnalysis(null);
    showToast(`Loaded sample: ${sample.label}`, "info");
  };

  const handleAnalyze = async () => {
    setApiError(null);
    const trimmed = form.rawText.trim();
    if (trimmed.length < 40) {
      setErrors((prev) => ({
        ...prev,
        rawText: "Paste at least 40 characters of contract text to analyze.",
      }));
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeContractApi({
        rawText: trimmed,
        category: form.category,
      });
      setAnalysis(result);

      // AI-assisted form filling: populate empty fields automatically
      setForm((prev) => ({
        ...prev,
        title: prev.title.trim() || result.suggestedTitle,
        category: result.suggestedCategory || prev.category,
        counterparty: prev.counterparty.trim() || result.suggestedCounterparty,
        monthlyOrTotalValue:
          prev.monthlyOrTotalValue.trim() || result.suggestedValue,
      }));
      setErrors({});
      showToast(
        result.analysisSource === "gemini"
          ? "Gemini AI analysis complete & form auto-filled!"
          : "Risk analysis complete & form auto-filled!",
        "success"
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to analyze document.";
      setApiError(msg);
      showToast(msg, "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const validateBeforeSave = (): boolean => {
    const nextErrors: FormErrors = {};
    if (form.title.trim().length < 3) {
      nextErrors.title = "Document title must be at least 3 characters.";
    }
    if (form.counterparty.trim().length < 2) {
      nextErrors.counterparty = "Enter the landlord, client, or vendor name.";
    }
    if (form.rawText.trim().length < 40) {
      nextErrors.rawText = "Agreement text must be at least 40 characters.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveToWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (!validateBeforeSave()) {
      showToast("Please fix the highlighted form fields.", "error");
      return;
    }

    setSaving(true);
    try {
      const activeAnalysis =
        analysis ??
        (await analyzeContractApi({
          rawText: form.rawText.trim(),
          category: form.category,
        }));

      const created = await addDocument({
        title: form.title.trim(),
        category: form.category,
        counterparty: form.counterparty.trim(),
        effectiveDate: form.effectiveDate,
        monthlyOrTotalValue:
          form.monthlyOrTotalValue.trim() || "Not specified",
        status:
          activeAnalysis.safetyScore < 55 ? "needs_review" : "negotiating",
        rawText: form.rawText.trim(),
        safetyScore: activeAnalysis.safetyScore,
        riskLevel: activeAnalysis.riskLevel,
        summary: activeAnalysis.summary,
        analysisSource: activeAnalysis.analysisSource,
        clauses: activeAnalysis.clauses,
        missingProtections: activeAnalysis.missingProtections,
      });

      showToast("Agreement saved to your ClearClause workspace!", "success");
      router.push(`/documents/${created.id}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to save agreement.";
      setApiError(msg);
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge tone="teal">
            <Sparkles className="h-3 w-3" />
            AI Clause Scanner &amp; Smart Form Auto-Fill
          </Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Analyze a Lease or Contract
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Paste your agreement below.{" "}
            {geminiConfigured
              ? "Google Gemini will scan for hidden risks, auto-fill your metadata, and suggest fair redlines."
              : "Our risk engine will extract clauses, auto-fill metadata, and suggest redlines (add GEMINI_API_KEY in .env.local for live Gemini)."}
          </p>
        </div>
      </div>

      {/* Sample Presets */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <FileText className="h-4 w-4 text-[#0f4c5c]" />
            Try a Realistic Sample
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SAMPLE_RAW_TEXTS).map(([key, sample]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  loadSample(key as keyof typeof SAMPLE_RAW_TEXTS)
                }
                className="rounded-xl border border-[#e5e2db] bg-[#faf9f6] px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#0f4c5c] hover:text-[#0f4c5c]"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Controlled Form */}
        <form
          onSubmit={handleSaveToWorkspace}
          noValidate
          className="min-w-0 space-y-5 lg:col-span-7"
        >
          <Card className="space-y-5 p-6">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="rawText"
                  className="text-sm font-semibold text-slate-800"
                >
                  1. Paste Contract or Lease Text *
                </label>
                <span className="text-xs text-slate-400">
                  {form.rawText.length} chars
                </span>
              </div>
              <textarea
                id="rawText"
                rows={9}
                value={form.rawText}
                onChange={(e) => updateField("rawText", e.target.value)}
                placeholder="Paste lease clauses, freelance MSA, SaaS order form, or job offer terms here..."
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                  errors.rawText
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-[#e5e2db] focus:border-[#0f4c5c]"
                }`}
              />
              {errors.rawText && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.rawText}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  AI extracts clauses and auto-fills fields below.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  loading={analyzing}
                  onClick={() => void handleAnalyze()}
                >
                  <Wand2 className="h-4 w-4" />
                  Analyze &amp; Auto-Fill Fields
                </Button>
              </div>
            </div>

            <hr className="border-[#efeae2]" />

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-800">
                2. Agreement Details (Controlled Form)
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="title"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Document Title *
                  </label>
                  <input
                    id="title"
                    type="text"
                    value={form.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="e.g., Maple Street Lease"
                    className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none ${
                      errors.title
                        ? "border-rose-400 focus:border-rose-500"
                        : "border-[#e5e2db] focus:border-[#0f4c5c]"
                    }`}
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="category"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Agreement Category
                  </label>
                  <select
                    id="category"
                    value={form.category}
                    onChange={(e) =>
                      updateField(
                        "category",
                        e.target.value as DocumentCategory
                      )
                    }
                    className="w-full rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f4c5c] focus:outline-none"
                  >
                    <option value="lease">Residential Lease</option>
                    <option value="freelance">Freelance / MSA</option>
                    <option value="saas">SaaS Vendor Order</option>
                    <option value="employment">Employment Offer</option>
                    <option value="nda">Mutual / One-Way NDA</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="counterparty"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Counterparty (Landlord / Client / Vendor) *
                  </label>
                  <input
                    id="counterparty"
                    type="text"
                    value={form.counterparty}
                    onChange={(e) =>
                      updateField("counterparty", e.target.value)
                    }
                    placeholder="e.g., Oakridge Properties LLC"
                    className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none ${
                      errors.counterparty
                        ? "border-rose-400 focus:border-rose-500"
                        : "border-[#e5e2db] focus:border-[#0f4c5c]"
                    }`}
                  />
                  {errors.counterparty && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.counterparty}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="value"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Monthly Rent or Contract Value
                  </label>
                  <input
                    id="value"
                    type="text"
                    value={form.monthlyOrTotalValue}
                    onChange={(e) =>
                      updateField("monthlyOrTotalValue", e.target.value)
                    }
                    placeholder="e.g., $2,150 / month"
                    className="w-full rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f4c5c] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="effectiveDate"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Target Signing / Start Date
                  </label>
                  <input
                    id="effectiveDate"
                    type="date"
                    value={form.effectiveDate}
                    onChange={(e) =>
                      updateField("effectiveDate", e.target.value)
                    }
                    className="w-full rounded-xl border border-[#e5e2db] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f4c5c] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {apiError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button type="submit" size="lg" loading={saving}>
                <Save className="h-4 w-4" />
                Save &amp; Open Negotiation Studio
              </Button>
            </div>
          </Card>
        </form>

        {/* Right: Live AI Preview */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {!analysis ? (
            <Card className="flex h-full min-h-[360px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0f4c5c]/10 text-[#0f4c5c]">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                AI Risk Preview Appears Here
              </h2>
              <p className="mt-1.5 max-w-xs text-sm text-slate-500">
                Select a sample or paste your contract text, then click{" "}
                <span className="font-medium text-slate-700">
                  Analyze &amp; Auto-Fill Fields
                </span>{" "}
                to see flagged clauses and redlines immediately.
              </p>
            </Card>
          ) : (
            <Card className="space-y-5 p-6">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  tone={
                    analysis.safetyScore < 55
                      ? "danger"
                      : analysis.safetyScore < 80
                        ? "warning"
                        : "success"
                  }
                >
                  {analysis.riskLevel}
                </Badge>
                <span className="text-xs font-medium text-slate-500">
                  Engine:{" "}
                  {analysis.analysisSource === "gemini"
                    ? "Google Gemini"
                    : "Heuristic Scanner"}
                </span>
              </div>

              <RiskMeter score={analysis.safetyScore} />

              <p className="text-sm leading-relaxed text-slate-700">
                {analysis.summary}
              </p>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Flagged Clauses ({analysis.clauses.length})
                </h3>
                {analysis.clauses.map((clause) => (
                  <div
                    key={clause.id}
                    className="rounded-xl border border-[#e5e2db] bg-[#faf9f6] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {clause.title}
                      </span>
                      <Badge
                        tone={
                          clause.severity === "high"
                            ? "danger"
                            : clause.severity === "medium"
                              ? "warning"
                              : "info"
                        }
                      >
                        {clause.severity}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {clause.impact}
                    </p>
                  </div>
                ))}
              </div>

              {analysis.missingProtections.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Missing Protections
                  </h3>
                  {analysis.missingProtections.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 text-xs text-amber-950"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <div>
                        <p className="font-semibold">{item.title}</p>
                        <p className="text-amber-900/80">
                          {item.recommendation}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
