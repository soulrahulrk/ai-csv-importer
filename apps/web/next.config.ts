import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // `standalone` bundles a minimal server + traced node_modules for Docker.
  output: 'standalone',
  // In a monorepo, point file tracing at the repo root so shared workspace
  // packages are resolved and included correctly in the standalone output.
  outputFileTracingRoot: path.join(__dirname, '../..'),
};

export default nextConfig;
