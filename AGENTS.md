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

- Render the uploaded public site through a shared Elementor presentation adapter and generated CSS, so source layout settings remain consistent across React pages.
- Keep WordPress executable code and account records out of this presentation-only conversion, because the PHP installer cannot run on the target runtime.

- Keep site motion in the shared client-side motion hook with observer cleanup and reduced-motion handling, so every converted page retains its source layout and accessibility.
- Apply leadership presentation updates in the shared team renderer rather than modifying recovered layouts, so all public team pages stay consistent without changing customer testimonials.
- Use shared gutter tokens on section bands and mark nested layout shells in the presentation adapter to prevent compounded side spacing while retaining source column widths.
- Derive alignment, card insets and card-row or split-list layouts from classes the presentation adapter adds (e-align-*, e-surface, e-card-row, e-split-list) and shared spacing tokens, so every page follows one alignment system instead of per-page fixes.
- Keep the default container gap at zero and rely on source margins, because the source theme sizes side-by-side columns as exact percentages.
