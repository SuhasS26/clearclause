import { GoogleGenAI } from "@google/genai";
import type {
  AIAnalysisResult,
  ClauseFlag,
  ContractDocument,
  DocumentCategory,
  NegotiationTone,
  RiskSeverity,
} from "@/types/contract";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

function computeRiskLevel(
  score: number
): "High Risk" | "Moderate Risk" | "Low Risk" {
  if (score < 55) return "High Risk";
  if (score < 80) return "Moderate Risk";
  return "Low Risk";
}

function inferCategory(text: string): DocumentCategory {
  const lower = text.toLowerCase();
  if (
    lower.includes("landlord") ||
    lower.includes("tenant") ||
    lower.includes("lease") ||
    lower.includes("security deposit")
  ) {
    return "lease";
  }
  if (
    lower.includes("contractor") ||
    lower.includes("deliverables") ||
    lower.includes("milestone") ||
    lower.includes("freelance")
  ) {
    return "freelance";
  }
  if (
    lower.includes("subscription") ||
    lower.includes("saas") ||
    lower.includes("sla") ||
    lower.includes("order form")
  ) {
    return "saas";
  }
  if (
    lower.includes("confidential information") ||
    lower.includes("non-disclosure") ||
    lower.includes("disclosing party")
  ) {
    return "nda";
  }
  if (
    lower.includes("employee") ||
    lower.includes("compensation") ||
    lower.includes("offer letter")
  ) {
    return "employment";
  }
  return "freelance";
}

function extractCounterparty(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines.slice(0, 12)) {
    const match = line.match(
      /(?:landlord|client|vendor|company|employer|disclosing party)\s*[:\-]\s*(.+)/i
    );
    if (match && match[1]) {
      return match[1].trim().slice(0, 80);
    }
  }
  return "Counterparty Organization";
}

function extractValue(text: string): string {
  const moneyMatch = text.match(/\$[\d,]+(?:\.\d{2})?(?:\s*\/\s*(?:month|year|mo|yr))?/i);
  if (moneyMatch) {
    return moneyMatch[0];
  }
  return "Not specified";
}

function extractTitle(text: string, category: DocumentCategory): string {
  const firstLine =
    text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 4 && l.length < 72) ?? "";
  const counterparty = extractCounterparty(text);
  if (counterparty !== "Counterparty Organization") {
    const labelMap: Record<DocumentCategory, string> = {
      lease: "Lease Agreement",
      freelance: "Contractor Agreement",
      employment: "Employment Offer",
      saas: "SaaS Subscription",
      nda: "Mutual NDA",
    };
    return `${counterparty.split(" ").slice(0, 3).join(" ")} — ${labelMap[category]}`;
  }
  return firstLine || "Reviewed Agreement";
}

function extractSentence(text: string, keywordRegex: RegExp): string {
  const sentences = text
    .replace(/\r?\n+/g, " ")
    .split(/(?<=[.!?])\s+/);
  const found = sentences.find((s) => keywordRegex.test(s));
  return (found ?? text.slice(0, 220)).trim().slice(0, 340);
}

/**
 * Deterministic fallback analyzer used automatically when GEMINI_API_KEY
 * is not configured so local development and offline demos remain functional.
 */
export function runHeuristicAnalysis(
  rawText: string,
  hintCategory?: DocumentCategory
): AIAnalysisResult {
  const category = hintCategory || inferCategory(rawText);
  const lower = rawText.toLowerCase();
  const clauses: ClauseFlag[] = [];

  const rules: Array<{
    regex: RegExp;
    title: string;
    category: string;
    severity: RiskSeverity;
    impact: string;
    redline: string;
  }> = [
    {
      regex: /auto[- ]?renew|automatically renews|certified mail|renewal pricing/i,
      title: "Restrictive Auto-Renewal Lock-In",
      category: "Auto-Renewal",
      severity: "high",
      impact:
        "Long advance notice windows or automatic price escalations can trap you in an unwanted renewal term.",
      redline:
        "Agreement converts to month-to-month (or requires affirmative written renewal) with at least 30 days' email notice and renewal increases capped at 5%.",
    },
    {
      regex: /unlimited liability|indemnify|waives all claims|negligence|consequential/i,
      title: "One-Sided Liability & Indemnity Shift",
      category: "Liability & Indemnity",
      severity: "high",
      impact:
        "Exposes you to uncapped damages or requires compensating the other party even for their own mistakes.",
      redline:
        "Neither party is liable for indirect or consequential damages, and aggregate liability is capped at fees paid in the prior 12 months (or actual proven direct damages).",
    },
    {
      regex: /non[- ]?compete|shall not provide|24 months|worldwide/i,
      title: "Overbroad Non-Compete Restriction",
      category: "Non-Compete",
      severity: "high",
      impact:
        "Restricts your ability to earn a living or serve unrelated clients across an entire industry.",
      redline:
        "Replace non-compete language with standard mutual confidentiality protecting only the counterparty's non-public proprietary materials.",
    },
    {
      regex: /intellectual property|perpetual property|prior to full payment|pre-existing tools/i,
      title: "Aggressive IP Assignment Scope",
      category: "IP Ownership",
      severity: "high",
      impact:
        "Transfers ownership of your reusable tools or assigns final work before you are actually paid.",
      redline:
        "Ownership of custom deliverables transfers only upon full payment; signer retains all pre-existing tools, templates, and general know-how.",
    },
    {
      regex: /security deposit|wear|administrative.*fee|without itemized/i,
      title: "Broad Security Deposit Deductions",
      category: "Deposit & Fees",
      severity: "medium",
      impact:
        "Permits non-itemized charges or deductions for normal wear and tear upon move-out.",
      redline:
        "Deductions are limited strictly to documented damage beyond normal wear and tear, with itemized receipts delivered within 21 days.",
    },
    {
      regex: /enter.*without prior notice|any time without|suspend.*without refund/i,
      title: "Unilateral Access or Termination",
      category: "Privacy & Entry",
      severity: "medium",
      impact:
        "Grants one-sided entry, suspension, or termination rights without adequate notice or cure period.",
      redline:
        "Require at least 24 hours' advance written notice for non-emergency entry and a 15-day cure window before termination for convenience.",
    },
    {
      regex: /net 90|withhold payment|subjective satisfaction|no refund/i,
      title: "Delayed or Subjective Payment Terms",
      category: "Payment Terms",
      severity: "high",
      impact:
        "Long payout delays or subjective acceptance criteria create severe cash-flow and non-payment risk.",
      redline:
        "Set invoices to Net 15 from milestone delivery with objective written acceptance criteria and a 5-business-day review window.",
    },
    {
      regex: /train models|commercialize.*data|perpetual, irrevocable license/i,
      title: "Broad Data & AI Training Rights",
      category: "Data Privacy",
      severity: "medium",
      impact:
        "Allows the vendor to reuse or train AI models on your private or customer-uploaded records.",
      redline:
        "Customer data is processed strictly to deliver the contracted service and may not be used to train external AI models or commercialized.",
    },
  ];

  rules.forEach((rule, idx) => {
    if (rule.regex.test(lower)) {
      clauses.push({
        id: `cl-heur-${Date.now()}-${idx}`,
        title: rule.title,
        category: rule.category,
        severity: rule.severity,
        quote: extractSentence(rawText, rule.regex),
        impact: rule.impact,
        suggestedRedline: rule.redline,
        resolved: false,
      });
    }
  });

  if (clauses.length === 0) {
    clauses.push({
      id: `cl-heur-${Date.now()}-0`,
      title: "General Ambiguity & Missing Cap Check",
      category: "General Terms",
      severity: "low",
      quote: rawText.trim().slice(0, 220),
      impact:
        "No glaring trap keywords were matched, though vague scope or missing notice windows should still be confirmed before signing.",
      suggestedRedline:
        "Confirm written notice periods (at least 30 days), mutual liability limits, and clear termination remedies.",
      resolved: false,
    });
  }

  const penalty = clauses.reduce((acc, c) => {
    if (c.severity === "high") return acc + 18;
    if (c.severity === "medium") return acc + 10;
    return acc + 4;
  }, 0);
  const safetyScore = Math.max(18, Math.min(94, 96 - penalty));

  const missingProtections = [
    {
      id: `mp-heur-${Date.now()}-1`,
      title: "Mutual Termination & Cure Period",
      recommendation:
        "Ensure both sides receive a 15-day written notice and cure period before any termination or penalty takes effect.",
    },
    {
      id: `mp-heur-${Date.now()}-2`,
      title: "Dispute Venue & Prevailing-Party Fee Parity",
      recommendation:
        "Avoid one-sided attorney-fee shifting; specify small-claims or local mediation before formal litigation.",
    },
  ];

  const highCount = clauses.filter((c) => c.severity === "high").length;

  return {
    suggestedTitle: extractTitle(rawText, category),
    suggestedCategory: category,
    suggestedCounterparty: extractCounterparty(rawText),
    suggestedValue: extractValue(rawText),
    safetyScore,
    riskLevel: computeRiskLevel(safetyScore),
    summary: `Identified ${clauses.length} clause(s) needing attention (${highCount} high-severity). Prioritizing clear notice windows, balanced liability caps, and fair payment/deposit protections will meaningfully reduce your signing risk.`,
    analysisSource: "heuristic",
    clauses,
    missingProtections,
  };
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    suggestedTitle: { type: "string" },
    suggestedCategory: {
      type: "string",
      enum: ["lease", "freelance", "employment", "saas", "nda"],
    },
    suggestedCounterparty: { type: "string" },
    suggestedValue: { type: "string" },
    safetyScore: { type: "integer" },
    summary: { type: "string" },
    clauses: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: { type: "string" },
          severity: { type: "string", enum: ["high", "medium", "low"] },
          quote: { type: "string" },
          impact: { type: "string" },
          suggestedRedline: { type: "string" },
        },
        required: [
          "title",
          "category",
          "severity",
          "quote",
          "impact",
          "suggestedRedline",
        ],
      },
    },
    missingProtections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          recommendation: { type: "string" },
        },
        required: ["title", "recommendation"],
      },
    },
  },
  required: [
    "suggestedTitle",
    "suggestedCategory",
    "suggestedCounterparty",
    "suggestedValue",
    "safetyScore",
    "summary",
    "clauses",
    "missingProtections",
  ],
};

export async function analyzeContractWithGemini(
  rawText: string,
  hintCategory?: DocumentCategory
): Promise<AIAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return runHeuristicAnalysis(rawText, hintCategory);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are ClearClause, an expert plain-English contract & lease risk analyst protecting everyday renters, freelancers, employees, and small businesses.
Analyze the following agreement text and return structured JSON matching the schema.
- suggestedTitle: concise 3-7 word title for tracking this document.
- suggestedCategory: one of lease, freelance, employment, saas, nda${hintCategory ? ` (user hinted: ${hintCategory})` : ""}.
- suggestedCounterparty: landlord, client, employer, or vendor name found in text.
- suggestedValue: monthly rent, total fee, salary, or subscription value (e.g. "$2,150 / month").
- safetyScore: integer 0-100 (higher = safer and more balanced for the signer).
- summary: 2-3 clear sentences explaining the main risks and overall fairness.
- clauses: 2 to 6 most important risky or notable clauses, each with an exact verbatim quote from the text, plain-English impact, and a concrete balanced suggestedRedline.
- missingProtections: 1 to 3 protective clauses that are absent and should be added.

Agreement text:
"""
${rawText.slice(0, 14000)}
"""`;

    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      input: prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: ANALYSIS_RESPONSE_SCHEMA,
      },
    });

    const rawJson = interaction.output_text;
    if (!rawJson) {
      throw new Error("Empty response from Gemini Interactions API.");
    }

    const parsed = JSON.parse(rawJson) as {
      suggestedTitle: string;
      suggestedCategory: DocumentCategory;
      suggestedCounterparty: string;
      suggestedValue: string;
      safetyScore: number;
      summary: string;
      clauses: Array<Omit<ClauseFlag, "id" | "resolved">>;
      missingProtections: Array<{ title: string; recommendation: string }>;
    };

    const score = Math.max(0, Math.min(100, Math.round(parsed.safetyScore)));
    const stamp = Date.now();

    return {
      suggestedTitle: parsed.suggestedTitle || "Analyzed Agreement",
      suggestedCategory: parsed.suggestedCategory || hintCategory || "freelance",
      suggestedCounterparty:
        parsed.suggestedCounterparty || "Counterparty Organization",
      suggestedValue: parsed.suggestedValue || "Not specified",
      safetyScore: score,
      riskLevel: computeRiskLevel(score),
      summary: parsed.summary,
      analysisSource: "gemini",
      clauses: (parsed.clauses || []).map((c, index) => ({
        id: `cl-gem-${stamp}-${index}`,
        title: c.title,
        category: c.category,
        severity: c.severity,
        quote: c.quote,
        impact: c.impact,
        suggestedRedline: c.suggestedRedline,
        resolved: false,
      })),
      missingProtections: (parsed.missingProtections || []).map((m, index) => ({
        id: `mp-gem-${stamp}-${index}`,
        title: m.title,
        recommendation: m.recommendation,
      })),
    };
  } catch (err) {
    console.warn("Gemini analysis fallback triggered:", err);
    return runHeuristicAnalysis(rawText, hintCategory);
  }
}

export async function generateNegotiationEmail(
  doc: ContractDocument,
  tone: NegotiationTone,
  selectedClauseIds?: string[]
): Promise<{ draft: string; source: "gemini" | "heuristic" }> {
  const targetClauses = doc.clauses.filter((c) => {
    if (selectedClauseIds && selectedClauseIds.length > 0) {
      return selectedClauseIds.includes(c.id);
    }
    return !c.resolved;
  });

  const clausesToAddress =
    targetClauses.length > 0 ? targetClauses : doc.clauses.slice(0, 3);

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== "your_gemini_api_key_here") {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const toneGuide: Record<NegotiationTone, string> = {
        collaborative:
          "warm, cooperative, solution-oriented, assuming good faith while protecting fairness",
        firm: "confident, clear, business-like, setting firm boundaries on non-negotiable protections",
        formal:
          "polished, formal legal-review style suitable for procurement, HR, or corporate counsel",
      };

      const clauseDetails = clausesToAddress
        .map(
          (c, idx) =>
            `${idx + 1}. ${c.title} (${c.severity.toUpperCase()}):
   Current wording: "${c.quote}"
   Proposed revision: "${c.suggestedRedline}"`
        )
        .join("\n\n");

      const interaction = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: `Write a concise, ready-to-send negotiation email regarding "${doc.title}" with ${doc.counterparty}.
Tone: ${toneGuide[tone]}.
Include a clear Subject line, brief appreciative opening, numbered redline requests using the exact proposed revisions below, and a polite closing to finalize and sign promptly.

Clauses to revise:
${clauseDetails}`,
      });

      if (interaction.output_text) {
        return { draft: interaction.output_text.trim(), source: "gemini" };
      }
    } catch (err) {
      console.warn("Gemini negotiation draft fallback triggered:", err);
    }
  }

  const openingByTone: Record<NegotiationTone, string> = {
    collaborative: `Thank you for sending over the ${doc.title}. I'm excited to move forward with ${doc.counterparty} and want to align on a few quick wording updates so everything is fair and clear for both sides before I sign.`,
    firm: `Thank you for sharing the ${doc.title}. Before I can execute this agreement with ${doc.counterparty}, the following terms need to be revised to reflect standard balanced protections.`,
    formal: `Please find below our requested redlines to the ${doc.title} with ${doc.counterparty}. Upon incorporating these standard adjustments, we will be ready to proceed promptly with execution.`,
  };

  const bulletList = clausesToAddress
    .map(
      (c, i) =>
        `${i + 1}. ${c.title} (${c.category})\n   • Concern: ${c.impact}\n   • Proposed wording: "${c.suggestedRedline}"`
    )
    .join("\n\n");

  const draft = `Subject: Proposed Clause Updates — ${doc.title}

Hi ${doc.counterparty} team,

${openingByTone[tone]}

${bulletList}

Please let me know if you can issue an updated copy or addendum reflecting these adjustments—once updated, I am ready to sign right away.

Best regards,
[Your Name]`;

  return { draft, source: "heuristic" };
}
