export type DocumentCategory =
  | "lease"
  | "freelance"
  | "employment"
  | "saas"
  | "nda";

export type DocumentStatus =
  | "needs_review"
  | "negotiating"
  | "ready_to_sign"
  | "signed";

export type RiskSeverity = "high" | "medium" | "low";

export type AnalysisSource = "gemini" | "heuristic";

export type NegotiationTone = "collaborative" | "firm" | "formal";

export interface ClauseFlag {
  id: string;
  title: string;
  category: string;
  severity: RiskSeverity;
  quote: string;
  impact: string;
  suggestedRedline: string;
  resolved: boolean;
  userNote?: string;
}

export interface MissingProtection {
  id: string;
  title: string;
  recommendation: string;
}

export interface ContractDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  counterparty: string;
  effectiveDate: string;
  monthlyOrTotalValue: string;
  status: DocumentStatus;
  rawText: string;
  safetyScore: number;
  riskLevel: "High Risk" | "Moderate Risk" | "Low Risk";
  summary: string;
  analysisSource: AnalysisSource;
  clauses: ClauseFlag[];
  missingProtections: MissingProtection[];
  negotiationDraft?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AIAnalysisResult {
  suggestedTitle: string;
  suggestedCategory: DocumentCategory;
  suggestedCounterparty: string;
  suggestedValue: string;
  safetyScore: number;
  riskLevel: "High Risk" | "Moderate Risk" | "Low Risk";
  summary: string;
  analysisSource: AnalysisSource;
  clauses: ClauseFlag[];
  missingProtections: MissingProtection[];
}

export interface DocumentFilters {
  search: string;
  category: DocumentCategory | "all";
  status: DocumentStatus | "all";
  riskOnly: boolean;
}
