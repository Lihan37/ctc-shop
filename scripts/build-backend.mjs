import { build } from 'esbuild';
await build({
  entryPoints: ['backend/src/index.ts'],
  outdir: 'dist/backend',
  bundle: true,
  packages: 'external',
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
});
