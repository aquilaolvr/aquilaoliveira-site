import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

// Cache do site na Cloudflare (docs/GUIA-CLOUDFLARE-WORKERS.md):
// - páginas ISR (revalidate = 60) guardadas no R2 (bucket aquilaoliveira-next-cache);
// - revalidatePath() do painel marcado no D1 (tabela revalidations);
// - a fila (Durable Object) refaz em segundo plano as páginas vencidas.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
  tagCache: d1NextTagCache,
});
