import { test } from "node:test";
import assert from "node:assert/strict";

// MEDIA_URL é lida ao carregar o módulo: define a variável antes do import.
process.env.NEXT_PUBLIC_MEDIA_URL = "https://media.aquilaoliveira.com/";
const { mediaSrc, canOptimize, withMedia } = await import("../lib/media.ts");

test("arquivo fixo de public/media vai para /site/ no R2", () =>
  assert.equal(mediaSrc("/media/images/projetos/sesi-capa.webp"), "https://media.aquilaoliveira.com/site/images/projetos/sesi-capa.webp"));
test("URL completa e vazio passam direto", () => {
  assert.equal(mediaSrc("https://i.ytimg.com/vi/x/hq.jpg"), "https://i.ytimg.com/vi/x/hq.jpg");
  assert.equal(mediaSrc(null), null);
});
test("otimiza só o que é nosso", () => {
  assert.ok(canOptimize("/media/images/a.webp"));
  assert.ok(canOptimize("https://media.aquilaoliveira.com/projects/1/poster.webp"));
  assert.ok(!canOptimize("https://media.aquilaoliveira.com.evil.example/a.webp"));
  assert.ok(!canOptimize("https://i.ytimg.com/vi/x/hq.jpg"));
});
test("projeto: capa, clipes e fotos apontam para o R2", () => {
  const p = withMedia({ cover_url: "/media/images/a.webp", clip_mp4_url: "/media/video/a.mp4", clip_webm_url: null,
    stills: ["/media/images/b.webp", "https://x.supabase.co/storage/v1/object/public/media/c.webp"], title: "/media/não-mexe" });
  assert.equal(p.cover_url, "https://media.aquilaoliveira.com/site/images/a.webp");
  assert.equal(p.clip_mp4_url, "https://media.aquilaoliveira.com/site/video/a.mp4");
  assert.equal(p.clip_webm_url, null);
  assert.deepEqual(p.stills, ["https://media.aquilaoliveira.com/site/images/b.webp", "https://x.supabase.co/storage/v1/object/public/media/c.webp"]);
  assert.equal(p.title, "/media/não-mexe");
});
