"use client";
/** Reduz para no máximo `max` px no lado maior e converte para webp (ou jpeg, se o navegador não gerar webp). */
export async function imagemParaWebp(file: Blob, max = 1600): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const tenta = (tipo: string) => new Promise<Blob | null>(r => c.toBlob(r, tipo, 0.85));
  const w = await tenta("image/webp");
  if (w && w.type === "image/webp") return { blob: w, ext: "webp" };
  const j = await tenta("image/jpeg");
  if (!j) throw new Error("Não consegui converter esta imagem.");
  return { blob: j, ext: "jpg" };
}

/** Duração (s) de um arquivo de vídeo, lida no navegador. */
export function duracaoDoVideo(file: Blob): Promise<number> {
  return new Promise((ok, erro) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); ok(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(url); erro(new Error("Não consegui ler este vídeo.")); };
    v.src = url;
  });
}
