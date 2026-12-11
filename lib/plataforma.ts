/** Reconhece a plataforma de um link de vídeo (puro: serve ao servidor e ao navegador). */
type Detected = { name: string; embed?: string; file?: string; warn?: string };

export function detect(url: string): Detected | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const h = u.hostname.replace(/^www\./, "");
    const yt = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
    if (yt) return { name: "YouTube", embed: `https://www.youtube.com/embed/${yt[1]}` };
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return { name: "Vimeo", embed: `https://player.vimeo.com/video/${vm[1]}` };
    const dr = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
    if (dr) return { name: "Google Drive", embed: `https://drive.google.com/file/d/${dr[1]}/preview` };
    if (h.includes("drive.google")) return { name: "Google Drive" };
    if (h.includes("dropbox")) return { name: "Dropbox" };
    const ig = u.pathname.match(/^\/(p|reel|tv)\/([\w-]+)/);
    if (h.endsWith("instagram.com") && ig) return { name: "Instagram", embed: `https://www.instagram.com/${ig[1]}/${ig[2]}/embed` };
    if (h.includes("instagram")) return { name: "Instagram" };
    if (h.includes("frame.io") || h === "f.io") return { name: "Frame.io", warn: "Ao salvar, o sistema baixa o arquivo do Frame.io, gera a thumb e guarda uma versão em 1080p para o site (leva alguns minutos). Até lá, o vídeo atual continua no ar." };
    if (/\.(mp4|mov|m4v|webm|mkv)$/i.test(u.pathname)) return { name: "Arquivo de vídeo", file: url };
    return { name: h };
  } catch { return null; }
}

