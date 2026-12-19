<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Architecture

- Signed-in pages live under `src/routes/_authenticated/` and read and write data with the
  browser client under row-level security; every record row carries the owner's `user_id`.
  Why: one studio per account, so no server functions are needed for ordinary data.
- Query definitions live in `src/lib/crm-queries.ts`, pure business rules in `src/lib/crm.ts`
  with tests in `src/test/`. Why: rules stay testable without a database.
- Dashboard totals come from the `dashboard_stats` SQL function, not from rows loaded in the
  browser. Why: totals must cover all rows, past the list response cap.
- The assistant answers through the `/api/assistant` server route, which checks the caller's sign-in,
  reads the studio's records as that user under row-level security and streams the Lovable AI
  Gateway reply; prompt text lives in `src/lib/assistant-context.ts`. Why: the AI key stays on the
  server and a studio can only ever be told about its own data.
- Voice calls with the assistant run through the `/api/live` socket relay in `src/lib/live-relay.server.ts`
  (dispatched from `src/server.ts` when published, from `live-vite-plugin.ts` in the preview); the browser
  side is `src/hooks/use-live-voice.ts`. The relay checks the sign-in token sent in the first message
  before opening a voice session, and answers record questions through the backend model from records
  read as that user. Why: a call is paid for by the workspace and may only ever tell a studio about itself.
