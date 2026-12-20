import { defineConfig } from 'vitest/config';

/**
 * Unit tests only. The Playwright suite in e2e/ drives the deployed site and
 * is run with `npm run e2e`, so it is excluded here.
 */
export default defineConfig({
  test: {
    include: ['{backend,web,shared}/src/**/*.test.ts'],
    environment: 'node',
  },
  resolve: {
    // The source uses NodeNext style `./x.js` specifiers, which are the
    // compiled names. Vitest reads the TypeScript, so they are mapped back.
    alias: [{ find: /^(\.{1,2}\/.*)\.js$/, replacement: '$1' }],
  },
});
