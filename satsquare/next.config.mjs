/** The static demo on GitHub Pages is built by scripts/build-pages.sh. */
const staticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: staticDemo,
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  ...(staticDemo && {
    // The full app checks the same files; the demo only holds part of them.
    typescript: { ignoreBuildErrors: true },
    eslint: { ignoreDuringBuilds: true },
    output: "export",
    trailingSlash: true,
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  }),
};

export default nextConfig;
