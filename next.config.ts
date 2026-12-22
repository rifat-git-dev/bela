import type { NextConfig } from 'next';

/* GitHub Pages serves plain files from a sub-folder, so that build sets PAGES_BASE=/bela.
   Local work and Vercel leave it empty. */
const base = process.env.PAGES_BASE ?? '';
const config: NextConfig = {
  devIndicators: false,
  turbopack: { root: __dirname },
  env: { NEXT_PUBLIC_BASE: base },
  ...(base ? { output: 'export', basePath: base, trailingSlash: true } : {}),
};
export default config;
