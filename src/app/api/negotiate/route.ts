import { NextResponse } from "next/server";
import { generateNegotiationEmail } from "@/lib/gemini-service";
import { getDocumentById, updateDocument } from "@/lib/store";
import type { NegotiationTone } from "@/types/contract";

const VALID_TONES: NegotiationTone[] = ["collaborative", "firm", "formal"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      documentId?: string;
      tone?: NegotiationTone;
      selectedClauseIds?: string[];
    };

    if (!body.documentId) {
      return NextResponse.json(
        { error: "documentId is required." },
        { status: 400 }
      );
    }

    const doc = await getDocumentById(body.documentId);
    if (!doc) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    const tone: NegotiationTone =
      body.tone && VALID_TONES.includes(body.tone) ? body.tone : "collaborative";

    const result = await generateNegotiationEmail(
      doc,
      tone,
      body.selectedClauseIds
    );

    await updateDocument(doc.id, { negotiationDraft: result.draft });
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/negotiate failed:", error);
    return NextResponse.json(
      { error: "Failed to generate negotiation draft." },
      { status: 500 }
    );
  }
}
