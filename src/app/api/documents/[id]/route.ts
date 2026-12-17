import { NextResponse } from "next/server";
import {
  deleteDocument,
  getDocumentById,
  updateDocument,
} from "@/lib/store";
import type { ContractDocument } from "@/types/contract";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const document = await getDocumentById(id);
    if (!document) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ document });
  } catch (error) {
    console.error("GET /api/documents/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to load document." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const patch = (await request.json()) as Partial<ContractDocument>;
    const updated = await updateDocument(id, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ document: updated });
  } catch (error) {
    console.error("PATCH /api/documents/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update document." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteDocument(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete document." },
      { status: 500 }
    );
  }
}
