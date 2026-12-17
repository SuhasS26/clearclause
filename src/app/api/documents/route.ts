import { NextResponse } from "next/server";
import { createDocument, readDocuments } from "@/lib/store";
import type { ContractDocument, DocumentCategory, DocumentStatus } from "@/types/contract";

const VALID_CATEGORIES: DocumentCategory[] = [
  "lease",
  "freelance",
  "employment",
  "saas",
  "nda",
];

const VALID_STATUSES: DocumentStatus[] = [
  "needs_review",
  "negotiating",
  "ready_to_sign",
  "signed",
];

export async function GET() {
  try {
    const documents = await readDocuments();
    return NextResponse.json({ documents });
  } catch (error) {
    console.error("GET /api/documents failed:", error);
    return NextResponse.json(
      { error: "Failed to load documents." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<ContractDocument>;

    const title = body.title?.trim();
    const counterparty = body.counterparty?.trim();
    const rawText = body.rawText?.trim();

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: "Title must be at least 3 characters." },
        { status: 400 }
      );
    }
    if (!counterparty || counterparty.length < 2) {
      return NextResponse.json(
        { error: "Counterparty name is required." },
        { status: 400 }
      );
    }
    if (!rawText || rawText.length < 30) {
      return NextResponse.json(
        { error: "Agreement text must be at least 30 characters." },
        { status: 400 }
      );
    }

    const category: DocumentCategory =
      body.category && VALID_CATEGORIES.includes(body.category)
        ? body.category
        : "freelance";

    const status: DocumentStatus =
      body.status && VALID_STATUSES.includes(body.status)
        ? body.status
        : "needs_review";

    const safetyScore =
      typeof body.safetyScore === "number"
        ? Math.max(0, Math.min(100, Math.round(body.safetyScore)))
        : 65;

    const riskLevel =
      safetyScore < 55
        ? "High Risk"
        : safetyScore < 80
          ? "Moderate Risk"
          : "Low Risk";

    const now = new Date().toISOString();
    const newDoc: ContractDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      category,
      counterparty,
      effectiveDate: body.effectiveDate || now.slice(0, 10),
      monthlyOrTotalValue: body.monthlyOrTotalValue?.trim() || "Not specified",
      status,
      rawText,
      safetyScore,
      riskLevel,
      summary:
        body.summary?.trim() ||
        "Saved to ClearClause workspace for clause-by-clause review.",
      analysisSource: body.analysisSource === "gemini" ? "gemini" : "heuristic",
      clauses: Array.isArray(body.clauses) ? body.clauses : [],
      missingProtections: Array.isArray(body.missingProtections)
        ? body.missingProtections
        : [],
      negotiationDraft: body.negotiationDraft,
      createdAt: now,
      updatedAt: now,
    };

    const created = await createDocument(newDoc);
    return NextResponse.json({ document: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/documents failed:", error);
    return NextResponse.json(
      { error: "Failed to create document." },
      { status: 500 }
    );
  }
}
