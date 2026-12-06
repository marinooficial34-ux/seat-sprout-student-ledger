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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Student edits and payment reads/writes use authenticated TanStack server functions with the caller's RLS-scoped client; never use the admin client for these ordinary operations.
- Edits use a validated field allowlist that excludes seat numbers, seat state and identifiers; preserve fixed seats and private photo paths.
- Photo replacement uploads a new private object and retains the previous photo; remove only a newly uploaded object if its save fails.
- Payment history is student-scoped and paginated; retrying a payment uses its stable ID to avoid duplicate entries.
- Attach the Supabase bearer token in function middleware while preserving request middleware; protected server functions validate caller access independently.
- Removing a member clears the seat row to the fixed empty-seat values via an authenticated server function, never a row DELETE; payments are removed first (admin-only by RLS) so they cannot leak to the seat's next occupant.
- The member code is derived from the seat number (S + number), not stored; why: seats are fixed and codes stay unique.
- The signed-in home is /menu; each module is a sibling route under _authenticated, and admin-only ones redirect in beforeLoad using the layout's esAdmin context; why: that flag only shapes the UI, RLS enforces access.
- Member search is local component state, not URL search; why: the auth layout's beforeLoad re-verifies the session on every navigation.
- Rotaciones and Cronogramas share one component over `actividades` filtered by `tipo`; a rotation stores the service in `titulo` and the institution in `lugar`; why: no new tables or columns.
- Account management (create, suspend, reset password, link seat) runs only through `cuentas.functions.ts`, which re-reads the caller's role from the database before using the admin client; why: these need the Auth admin API and the browser's role flag is not trusted.
- Public sign-up is not offered in the UI; accounts are created by an administrator with a one-time temporary password, and the auth layout blocks every module until it is changed.
