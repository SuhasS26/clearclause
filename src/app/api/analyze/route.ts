import { NextResponse } from "next/server";
import { analyzeContractWithGemini } from "@/lib/gemini-service";
import type { DocumentCategory } from "@/types/contract";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      rawText?: string;
      category?: DocumentCategory;
    };

    const rawText = body.rawText?.trim();
    if (!rawText || rawText.length < 40) {
      return NextResponse.json(
        {
          error:
            "Please provide at least 40 characters of agreement or lease text to analyze.",
        },
        { status: 400 }
      );
    }

    const analysis = await analyzeContractWithGemini(rawText, body.category);
    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("POST /api/analyze failed:", error);
    return NextResponse.json(
      { error: "AI analysis failed. Please try again." },
      { status: 500 }
    );
  }
}
