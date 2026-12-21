import { getSupabaseClient } from '../lib/supabase';
import type { SRSDocument } from '../types/srs';

const TABLE = 'srs_documents';

function readDocument(value: unknown): SRSDocument {
  if (
    !value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'string' ||
    !('sections' in value) || !Array.isArray(value.sections) ||
    !('projectName' in value) || typeof value.projectName !== 'string'
  ) {
    throw new Error('The saved SRS document has an unexpected format.');
  }
  return value as SRSDocument;
}

export async function createSrsDocument(document: SRSDocument): Promise<SRSDocument> {
  const { data, error } = await getSupabaseClient().from(TABLE)
    .insert({ id: document.id, document, created_at: document.createdAt, updated_at: document.updatedAt })
    .select('document').single();
  if (error) throw new Error(error.message);
  return readDocument(data.document);
}

export async function fetchSrsDocuments(): Promise<SRSDocument[]> {
  const documents: SRSDocument[] = [];
  const pageSize = 1000;
  while (true) {
    const start = documents.length;
    const { data, error, count } = await getSupabaseClient().from(TABLE)
      .select('document', { count: 'exact' })
      .order('updated_at', { ascending: false }).order('id')
      .range(start, start + pageSize - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    documents.push(...rows.map((row) => readDocument(row.document)));
    if (!rows.length || (count !== null ? documents.length >= count : rows.length < pageSize)) break;
  }
  return documents;
}

export async function fetchSrsDocument(id: string): Promise<SRSDocument | null> {
  const { data, error } = await getSupabaseClient().from(TABLE)
    .select('document').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? readDocument(data.document) : null;
}

export async function updateSrsDocument(document: SRSDocument): Promise<SRSDocument> {
  const { data, error } = await getSupabaseClient().from(TABLE)
    .update({ document, updated_at: document.updatedAt }).eq('id', document.id)
    .select('document').single();
  if (error) throw new Error(error.message);
  return readDocument(data.document);
}

export async function deleteSrsDocument(id: string): Promise<void> {
  const { error } = await getSupabaseClient().from(TABLE)
    .delete().eq('id', id).select('id').single();
  if (error) throw new Error(error.message);
}
