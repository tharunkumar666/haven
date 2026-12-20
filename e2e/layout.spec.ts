import { test, expect } from '@playwright/test';

/**
 * The frame around a page.
 *
 * Both of these were real: every page whose last element was not a band had
 * its content sitting directly on the footer's rule, and a short page left
 * the footer floating mid window with bare paper beneath it. Neither showed
 * up in any other check, because nothing had ever measured the bottom of a
 * page.
 */

const PUBLIC_PAGES = ['/', '/how', '/signin', '/signup'];
const WIDTHS = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1280, height: 800 },
];

for (const size of WIDTHS) {
  test(`${size.name}: content never sits on the footer rule`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });

    for (const path of PUBLIC_PAGES) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');

      const gap = await page.evaluate(() => {
        const main = document.querySelector('main');
        const foot = document.querySelector('footer.foot');
        if (!main || !foot) return null;
        const last = main.lastElementChild;
        if (!last) return null;
        const inner = last.querySelector('.container') ?? last;
        return Math.round(foot.getBoundingClientRect().top - inner.getBoundingClientRect().bottom);
      });

      expect(gap, `${path} at ${size.width}px has no space above the footer`).not.toBeNull();
      // The smallest the fluid gap ever resolves to is 40px. Anything under
      // 32 means the rule stopped applying.
      expect(gap!, `${path} at ${size.width}px`).toBeGreaterThanOrEqual(32);
    }
  });
}

test('a short page still puts the footer at the bottom of the window', async ({ page }) => {
  // A tall window and the shortest page, which is how the floating footer
  // was found in the first place.
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.goto('/signin');
  await page.waitForLoadState('networkidle');

  const below = await page.evaluate(() => {
    const foot = document.querySelector('footer.foot')!;
    return Math.round(window.innerHeight - foot.getBoundingClientRect().bottom);
  });

  // Zero, or negative when the page is long enough to scroll. Never a gap.
  expect(below, 'bare paper below the footer').toBeLessThanOrEqual(1);
});

test('the gap under the route strip scales with the viewport', async ({ page }) => {
  const seen: Record<string, number> = {};
  for (const size of WIDTHS) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/how');
    await page.waitForLoadState('networkidle');
    seen[size.name] = await page.evaluate(() => {
      const after = document.querySelector('.strip')?.nextElementSibling;
      return after ? parseFloat(getComputedStyle(after).paddingTop) : -1;
    });
  }

  // Fluid, not stepped: each size gets its own value, and none of them is
  // the old 120px hole under a 24px header bar.
  expect(seen['phone']).toBeGreaterThanOrEqual(32);
  expect(seen['laptop']).toBeLessThanOrEqual(64);
  expect(seen['laptop']).toBeGreaterThan(seen['phone']!);
});
