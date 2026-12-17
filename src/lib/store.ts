import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import type { ContractDocument } from "@/types/contract";
import { INITIAL_DOCUMENTS } from "@/lib/sample-data";

const PRIMARY_DATA_FILE = path.join(
  process.cwd(),
  "data",
  "runtime-documents.json"
);
const FALLBACK_DATA_FILE = path.join(os.tmpdir(), "clearclause-documents.json");

let memoryFallback: ContractDocument[] | null = null;

async function resolveStorePath(): Promise<string> {
  try {
    const dir = path.dirname(PRIMARY_DATA_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.access(dir);
    return PRIMARY_DATA_FILE;
  } catch {
    return FALLBACK_DATA_FILE;
  }
}

export async function readDocuments(): Promise<ContractDocument[]> {
  if (memoryFallback) {
    return memoryFallback;
  }

  const filePath = await resolveStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as ContractDocument[];
    if (Array.isArray(parsed)) {
      memoryFallback = parsed;
      return parsed;
    }
  } catch {
    // File does not exist yet; seed with realistic sample documents
  }

  const seeded = INITIAL_DOCUMENTS.map((doc) => ({ ...doc }));
  await writeDocuments(seeded);
  return seeded;
}

export async function writeDocuments(docs: ContractDocument[]): Promise<void> {
  memoryFallback = docs;
  const filePath = await resolveStorePath();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(docs, null, 2), "utf8");
  } catch {
    // In-memory fallback already updated
  }
}

export async function getDocumentById(
  id: string
): Promise<ContractDocument | null> {
  const docs = await readDocuments();
  return docs.find((d) => d.id === id) ?? null;
}

export async function createDocument(
  doc: ContractDocument
): Promise<ContractDocument> {
  const docs = await readDocuments();
  const updated = [doc, ...docs];
  await writeDocuments(updated);
  return doc;
}

export async function updateDocument(
  id: string,
  patch: Partial<ContractDocument>
): Promise<ContractDocument | null> {
  const docs = await readDocuments();
  const idx = docs.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const updatedDoc: ContractDocument = {
    ...docs[idx],
    ...patch,
    id: docs[idx].id,
    updatedAt: new Date().toISOString(),
  };
  const next = [...docs];
  next[idx] = updatedDoc;
  await writeDocuments(next);
  return updatedDoc;
}

export async function deleteDocument(id: string): Promise<boolean> {
  const docs = await readDocuments();
  const filtered = docs.filter((d) => d.id !== id);
  if (filtered.length === docs.length) return false;
  await writeDocuments(filtered);
  return true;
}
