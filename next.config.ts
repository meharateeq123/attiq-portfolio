import type { NextConfig } from "next";

// GitHub Pages serves this repo at /attiq-portfolio/ rather than the domain
// root, so every asset and internal link needs that prefix baked in at build
// time — there is no server here to rewrite it at request time. Left off
// locally (npm run dev) so nothing on the dev server needs the prefix too.
const isPagesBuild = Boolean(process.env.GITHUB_PAGES);
// A static export served from the domain root (Netlify drop, Cloudflare Pages,
// any plain file host): same output as the Pages build, but no path prefix.
const isRootExport = Boolean(process.env.STATIC_EXPORT);

// Every Pages-only key is added conditionally rather than set to an empty
// value locally: an empty-string basePath/assetPrefix is still "set" as far as
// Next is concerned, and under Turbopack it breaks next/font/google's asset
// resolution in `next dev` ("queries have exactly one entry").
const nextConfig: NextConfig = isPagesBuild
  ? {
      // No Node server on GitHub Pages: ship plain HTML/CSS/JS instead of
      // relying on the default server runtime.
      output: "export",
      basePath: "/attiq-portfolio",
      assetPrefix: "/attiq-portfolio",
      images: {
        // next/image's optimizer is a server feature; unused here anyway, but
        // this keeps a static export from failing if one is ever added.
        unoptimized: true,
      },
    }
  : isRootExport
    ? { output: "export", images: { unoptimized: true } }
    : {};

export default nextConfig;
