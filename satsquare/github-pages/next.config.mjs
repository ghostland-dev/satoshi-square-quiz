/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  basePath: "/satoshi-square-quiz",
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
};

export default nextConfig;
