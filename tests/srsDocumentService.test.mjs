import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('SRS document operations use the configured table', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_SUPABASE_URL;
  const originalKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
  const rows = new Map();
  let failNext = false;

  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(url.origin, 'https://example.supabase.co');
    assert.equal(url.pathname, '/rest/v1/srs_documents');
    const id = url.searchParams.get('id')?.replace(/^eq\./, '');
    const respond = (body, headers = {}, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    });
    if (failNext) {
      failNext = false;
      return respond({ message: 'Example database error' }, {}, 500);
    }
    if (request.method === 'POST') {
      const row = await request.json();
      rows.set(row.id, row);
      return respond(row);
    }
    if (request.method === 'PATCH') {
      const row = { ...rows.get(id), ...await request.json() };
      rows.set(id, row);
      return respond(row);
    }
    if (request.method === 'DELETE') {
      rows.delete(id);
      return respond({ id });
    }
    if (request.method === 'GET') {
      const selected = id ? (rows.has(id) ? [rows.get(id)] : []) : [...rows.values()];
      const offset = Number(url.searchParams.get('offset') || 0);
      const limit = Math.min(2, Number(url.searchParams.get('limit') || 2));
      const page = selected.slice(offset, offset + limit);
      return respond(page.map((row) => ({ document: row.document })), {
        'Content-Range': `${offset}-${offset + Math.max(0, page.length - 1)}/${selected.length}`,
      });
    }
    throw new Error(`Unexpected method ${request.method}`);
  };

  let server;
  try {
    server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom' });
    const service = await server.ssrLoadModule('/src/services/srsDocumentService.ts');
    const document = {
      id: 'doc_test', projectId: 'proj_test', projectName: 'Example', title: 'Example SRS',
      version: '1.0', author: 'Example', status: 'Draft', sections: [], warnings: [],
      completenessScore: 0, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
    };
    assert.deepEqual(await service.createSrsDocument(document), document);
    assert.deepEqual(await service.fetchSrsDocuments(), [document]);
    assert.deepEqual(await service.fetchSrsDocument(document.id), document);
    const updated = { ...document, status: 'Completed' };
    assert.deepEqual(await service.updateSrsDocument(updated), updated);
    assert.deepEqual(await service.fetchSrsDocument(document.id), updated);
    await service.deleteSrsDocument(document.id);
    assert.equal(await service.fetchSrsDocument(document.id), null);
    assert.deepEqual(await service.fetchSrsDocuments(), []);
    for (const id of ['doc_1', 'doc_2', 'doc_3']) await service.createSrsDocument({ ...document, id });
    assert.equal((await service.fetchSrsDocuments()).length, 3);
    failNext = true;
    await assert.rejects(service.fetchSrsDocuments(), /Example database error/);
  } finally {
    await server?.close();
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_SUPABASE_URL;
    else process.env.VITE_SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    else process.env.VITE_SUPABASE_PUBLISHABLE_KEY = originalKey;
  }
});
