import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // the project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Dangerously allow production builds to successfully complete even if
    // the project has type errors.
    ignoreBuildErrors: true,
  },
  serverExternalPackages: ["docx"],
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        docx: path.resolve(__dirname, "node_modules/docx/dist/index.mjs"),
      };
    }
    return config;
  },
};

export default nextConfig;
