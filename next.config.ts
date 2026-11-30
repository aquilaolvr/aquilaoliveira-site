import type { NextConfig } from "next";

/**
 * Site 100% estático: `npm run build` gera a pasta `out/`, que pode ser
 * enviada para qualquer hospedagem (FTP / cPanel / Apache / Nginx).
 */
const nextConfig: NextConfig = {
  output: "export",
  // /trabalhos -> out/trabalhos/index.html (funciona sem regras de rewrite)
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
