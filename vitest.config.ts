import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Unit tests only. The Playwright suite in e2e/ drives the deployed site and
 * is run with `npm run e2e`, so it is excluded here.
 */
export default defineConfig({
  test: {
    include: ['{backend,web,shared}/src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
  resolve: {
    // The same two aliases the web build uses, so a component under test
    // resolves its imports the way it does when it ships.
    alias: [
      {
        find: '@saath-home/shared',
        replacement: fileURLToPath(new URL('./shared/src/index.ts', import.meta.url)),
      },
      { find: /^@\//, replacement: fileURLToPath(new URL('./web/src/', import.meta.url)) },
      // The source uses NodeNext style `./x.js` specifiers, which are the
      // compiled names. Vitest reads the TypeScript, so they are mapped back.
      { find: /^(\.{1,2}\/.*)\.js$/, replacement: '$1' },
    ],
  },
});
