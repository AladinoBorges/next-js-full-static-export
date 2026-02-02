import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "export",
  distDir: "build",
  turbopack: {},
  typescript: {
    ignoreBuildErrors: true,
  },
  compiler: {
    styledComponents: true,
  }
};

export default nextConfig;
