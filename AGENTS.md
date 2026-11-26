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

## Architecture (VECTOR LAB)
- All vectorization goes through the `VectorizationPipeline` contract (`src/lib/engine/pipeline.ts`); UI never imports an engine directly — so WASM/WebGPU engines can be swapped via `registerPipelineFactory`.
- Heavy processing runs in a Web Worker (`workerBridge.ts` + `vectorize.worker.ts`) — UI must never block.
- 100% client-side: no network calls for processing — product requirement.
- Metrics (nodes, paths, size, ΔE) are computed from the actual optimized SVG markup / its rasterization at working resolution — never from estimates.
- Only list export formats that are implemented; disable+label unimplemented algorithm controls instead of faking them.
- Engine module contracts and status live in `src/lib/engine/modules/index.ts`; see `docs/ENGINE.md`.
