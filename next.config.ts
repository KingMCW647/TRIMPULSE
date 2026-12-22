import type { NextConfig } from 'next';

const previewHost = process.env.PREVIEW_HOSTNAME;

// Runtime data and build output must never be traced into server bundles:
// data/ holds the local SQLite database, uploads and renders, and the Sites
// build folder lives inside the project root. The app opens these paths at
// run time only.
const RUNTIME_EXCLUDES = [
  './data/**/*',
  './cache/**/*',
  './freebuff-sites-build/**/*',
  './.open-next/**/*',
  './worker/.venv/**/*',
];

const nextConfig: NextConfig = {
  serverExternalPackages: ['better-sqlite3', 'ffmpeg-static', 'ffprobe-static'],
  outputFileTracingExcludes: {
    '/*': RUNTIME_EXCLUDES,
    '*': RUNTIME_EXCLUDES,
  },
  ...(previewHost ? { allowedDevOrigins: [previewHost] } : {}),
};

export default nextConfig;
