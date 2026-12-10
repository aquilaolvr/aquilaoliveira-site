import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : undefined;
// Mídia no Cloudflare R2 (docs/GUIA-CLOUDFLARE-R2.md). O domínio fixo entra sempre; outro, se a variável apontar para ele.
const mediaUrl = (process.env.NEXT_PUBLIC_MEDIA_URL || "https://media.aquilaoliveira.com").replace(/\/$/, "");
const mediaHosts = [...new Set(["media.aquilaoliveira.com", new URL(mediaUrl).hostname])];
// Depois da migração, quando public/media sai do repositório, endereços antigos /media/… redirecionam para o R2.
const redirectLocalMedia = !existsSync("public/media");

const config: NextConfig = {
  poweredByHeader: false,
  // fotos, cards e thumbs não mudam de nome: o navegador guarda por 1 ano
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    ];
    return [
      { source: "/:path*", headers: security },
      // o painel não pode ser aberto dentro de outro site (evita clique enganoso em "Publicar")
      { source: "/admin/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
      // mídia kit é link fechado: buscadores não indexam
      { source: "/midia-kit", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      // apresentação SESI Escola de Heróis: link fechado (página e PDF)
      { source: "/sesi-escola-de-herois", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/sesi-escola-de-herois/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/og.jpg", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
    ];
  },
  // a versão 2 virou o site principal
  async redirects() {
    return [
      { source: "/v2", destination: "/", permanent: true },
      { source: "/v2/:path*", destination: "/:path*", permanent: true },
      // a página "Trabalhos" virou "Projetos"
      { source: "/trabalhos", destination: "/projetos", permanent: true },
      ...(redirectLocalMedia ? [{ source: "/media/:path*", destination: `${mediaUrl}/site/:path*`, permanent: true }] : []),
    ];
  },
  // página estática em public/sesi-escola-de-herois/: o Next não abre index.html sozinho
  async rewrites() {
    return [{ source: "/sesi-escola-de-herois", destination: "/sesi-escola-de-herois/index.html" }];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...mediaHosts.map(hostname => ({ protocol: "https" as const, hostname })),
      ...(supabaseHost ? [{ protocol: "https" as const, hostname: supabaseHost }] : []),
    ],
    // 75 = padrão; 85 = imagens de tela cheia (capa do projeto, abertura). O Next 16 só aceita as qualidades listadas.
    qualities: [75, 85],
    // os arquivos de mídia nunca mudam de nome (data/hora ou sorteio no nome): a versão otimizada vale por 1 ano
    minimumCacheTTL: 31536000,
  },
};
export default config;
