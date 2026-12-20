import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * The pages a visitor can reach without an account. The signed in screens
 * are not covered here, which is the remaining gap.
 */
const PUBLIC_PAGES = ['/', '/how', '/signin', '/signup'];

for (const path of PUBLIC_PAGES) {
  test(`${path} has no axe violations at AA`, async ({ page }, testInfo) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    if (results.violations.length > 0) {
      const summary = results.violations
        .map(
          (v) =>
            `${v.impact ?? 'unknown'} | ${v.id}: ${v.help}\n    ` +
            v.nodes
              .slice(0, 3)
              .map((n) => n.target.join(' '))
              .join('\n    '),
        )
        .join('\n  ');
      testInfo.attach('violations', { body: summary });
      console.log(`\n${path}\n  ${summary}`);
    }
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
}
