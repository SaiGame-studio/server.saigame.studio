import { legacyLuaPaths } from "./lib/tutorials/legacy-lua-paths.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return Object.entries(legacyLuaPaths).map(([source, destination]) => ({
      source: `/tutorials/${source}`,
      destination: `/tutorials/${destination}`,
      permanent: true,
    }));
  },
  // The tutorials page reads the static Tutorials and Tips markdown on the server (lib/tutorials/static-articles-server.ts)
  outputFileTracingIncludes: {
    '/tutorials/\\[\\[\\.\\.\\.path\\]\\]': ['./public/tutorial-tips/*.md', './public/tutorial-guides/*.md', './public/tutorial-lua/*.md'],
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: process.env.npm_package_version,
  },
}

export default nextConfig
