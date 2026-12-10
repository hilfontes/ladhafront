import type { NextConfig } from "next";

/**
 * Origem da API NestJS. Lida aqui directamente (e não de `src/lib/env.ts`)
 * porque este ficheiro corre antes do bundle da aplicação; a validação
 * completa das variáveis está em `src/lib/env.ts`.
 */
const apiUrl = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Ficha assinada até 5 MB (UC-01) + margem do multipart.
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    // Os cartazes vêm do backend através do rewrite /uploads → API (mesma
    // origem). Assim o optimizador de imagens não precisa de aceder a IPs
    // locais (bloqueado por omissão no Next 16).
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/brand/**", search: "" },
      // Banners do site público (página inicial e login).
      { pathname: "/site/**", search: "" },
    ],
    formats: ["image/avif", "image/webp"],
  },

  async rewrites() {
    return [{ source: "/uploads/:path*", destination: `${apiUrl}/uploads/:path*` }];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
