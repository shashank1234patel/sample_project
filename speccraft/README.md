<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/069da716-5b56-43b0-ad91-28b5858af964

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## SRS document storage

Set these Vite environment variables in `.env.local` for local development and in the Vercel project environment settings for deployments. Rebuild after changing them.

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The application expects the following proposed table. It is derived from the existing `SRSDocument` type and has not been checked against a remote schema.

| `srs_documents` column | Type | Purpose |
| --- | --- | --- |
| `id` | `text` primary key | Existing document ID |
| `document` | `jsonb` | Complete existing `SRSDocument`, including sections and tables |
| `created_at` | `timestamptz` | Document creation time |
| `updated_at` | `timestamptz` | Last save time, used to sort documents |

Provision the table in your Supabase project before using document storage. The app does not create the table or configure authentication or database policies. Document operations require the separately configured database access to allow them.

If Supabase rejects a document read or write (for example, because an RLS policy blocks the browser's publishable-key request), the app falls back to browser-local document storage so the current workspace remains usable. Local documents can be imported from the Documents page once Supabase access is configured. Browser-local documents are only available on that device and browser.

Projects, settings, activity and the existing demo session remain browser-local. Documents saved in the browser can be imported from the Documents page. Import skips IDs already present in Supabase and leaves the original local copies in place. The workspace reset in Settings clears local projects, document backups and activity and leaves Supabase documents intact.

Run the document service tests with `node --test tests/srsDocumentService.test.mjs`. These tests use a mock HTTP response and do not contact Supabase.
