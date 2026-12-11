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

/** Largura × altura de exibição de um arquivo de vídeo (o navegador já aplica a rotação gravada pelo celular). */
export function medidaDoVideo(file: Blob): Promise<{ w: number; h: number }> {
  return new Promise((ok, erro) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); if (v.videoWidth && v.videoHeight) ok({ w: v.videoWidth, h: v.videoHeight }); else erro(new Error("Sem medida.")); };
    v.onerror = () => { URL.revokeObjectURL(url); erro(new Error("Não consegui ler este vídeo.")); };
    v.src = url;
  });
}

/**
 * Logo pronto para o site: recorta as bordas vazias, tira o fundo branco/sólido (se a imagem não tiver transparência)
 * e reduz para no máximo 200 px de altura (800 de largura). Sempre PNG transparente.
 */
export async function logoParaPng(src: Blob | string): Promise<Blob> {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  const img = await new Promise<HTMLImageElement>((ok, erro) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("Não consegui abrir esta imagem.")); i.src = url;
  });
  if (typeof src !== "string") URL.revokeObjectURL(url);
  // SVG sem tamanho próprio: desenha grande para não perder qualidade
  let w = img.naturalWidth || 1200, h = img.naturalHeight || 600;
  const k0 = Math.min(1, 2000 / Math.max(w, h), Math.max(1, 1200 / w)); w = Math.round(w * k0); h = Math.round(h * k0);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h), d = px.data;
  // fundo sólido? (os 4 cantos opacos e parecidos) → vira transparente
  const canto = (x: number, y: number) => (y * w + x) * 4;
  const cs = [canto(0, 0), canto(w - 1, 0), canto(0, h - 1), canto(w - 1, h - 1)];
  const opaco = cs.every(i => d[i + 3] > 250);
  const [br, bg, bb] = [d[cs[0]], d[cs[0] + 1], d[cs[0] + 2]];
  if (opaco && cs.every(i => Math.abs(d[i] - br) + Math.abs(d[i + 1] - bg) + Math.abs(d[i + 2] - bb) < 30)) {
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.abs(d[i] - br) + Math.abs(d[i + 1] - bg) + Math.abs(d[i + 2] - bb);
      if (dist < 40) d[i + 3] = 0; else if (dist < 90) d[i + 3] = Math.min(d[i + 3], Math.round(((dist - 40) / 50) * 255));
    }
    ctx.putImageData(px, 0, 0);
  }
  // recorta as bordas vazias
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) throw new Error("A imagem está vazia.");
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, k = Math.min(1, 200 / ch, 800 / cw);
  const out = document.createElement("canvas"); out.width = Math.max(1, Math.round(cw * k)); out.height = Math.max(1, Math.round(ch * k));
  out.getContext("2d")!.drawImage(c, x0, y0, cw, ch, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob | null>(r => out.toBlob(r, "image/png"));
  if (!blob) throw new Error("Não consegui gerar o PNG.");
  return blob;
}

/** Quadro de um vídeo (perto de `seg` segundos) como imagem, para servir de capa (poster) na galeria. */
export function posterDoVideo(file: Blob, seg = 0.6): Promise<Blob> {
  return new Promise((ok, erro) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    const fim = (e?: Error, b?: Blob) => { URL.revokeObjectURL(url); if (b) ok(b); else erro(e ?? new Error("Não consegui ler este vídeo.")); };
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.onloadedmetadata = () => { v.currentTime = Math.min(seg, Math.max(0, (v.duration || 1) / 2)); };
    v.onseeked = () => {
      const c = document.createElement("canvas");
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext("2d")!.drawImage(v, 0, 0);
      c.toBlob(b => (b ? fim(undefined, b) : fim(new Error("Não consegui gerar a capa do vídeo."))), "image/jpeg", 0.9);
    };
    v.onerror = () => fim();
    v.src = url;
  });
}
