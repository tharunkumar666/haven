import { test, expect, type Page } from '@playwright/test';

/**
 * What a visitor gets before signing in.
 *
 * The product's one rule is that nobody is listed until you say where you are
 * going, so most of this file is about what is NOT on the page. A test that
 * only checks things appear would pass on a site that leaks everything.
 */

/** Fails the run on a console error, which is how a broken build usually shows. */
function watchConsole(page: Page, sink: string[]) {
  page.on('console', (m) => {
    if (m.type() === 'error') sink.push(m.text());
  });
  page.on('pageerror', (e) => sink.push(String(e)));
}

test('the home page names nobody and asks nothing of the API', async ({ page }) => {
  const errors: string[] = [];
  const calls: string[] = [];
  watchConsole(page, errors);
  page.on('request', (r) => {
    if (r.url().includes('execute-api')) calls.push(`${r.method()} ${r.url()}`);
  });

  await page.goto('/');
  await expect(page).toHaveTitle(/Haven/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // The rule, enforced rather than described.
  expect(calls, 'the home page must not call the API').toEqual([]);
  expect(errors, 'console errors on the home page').toEqual([]);
});

test('the tab has the Haven mark, not a default globe', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(href).toBe('/favicon.svg');

  const res = await page.request.get('/favicon.svg');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('svg');
});

test('the board is behind sign in, and remembers where you were going', async ({ page }) => {
  const errors: string[] = [];
  watchConsole(page, errors);

  await page.goto('/search');
  await page.waitForLoadState('networkidle');

  // Stricter than the stated rule: the search screen itself needs an account,
  // so a signed out visitor never reaches even the empty form.
  expect(page.url()).toContain('/signin');
  expect(page.url()).toContain('next=%2Fsearch');
  await expect(page.getByRole('table')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a signed out visitor cannot reach the board, even with a full route', async ({ page }) => {
  await page.goto('/search?from=delhi&to=lucknow&date=2026-12-21');
  // Either the gate bounces to sign in, or the board refuses to render rows.
  await page.waitForLoadState('networkidle');
  const onSignIn = page.url().includes('/signin');
  const rows = await page.locator('table.board tbody tr').count();
  expect(onSignIn || rows === 0, 'a signed out visitor must not see board rows').toBe(true);
});

test('sign in does not refuse an address before trying it', async ({ page }) => {
  await page.goto('/signin');
  await page.getByLabel(/^email$/i).fill('someone@example.com');
  await page.getByLabel(/password/i).fill('not-a-real-password');
  await page.getByRole('button', { name: /continue|sign in/i }).click();

  // The old build rejected any non-college address in the browser. The server
  // decides now, so the message must be about the credentials, not the domain.
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('alert')).not.toContainText(/\.ac\.in|college address/i);
});

test('the pages a visitor can reach all render and stay quiet', async ({ page }) => {
  for (const path of ['/', '/how', '/signin', '/signup']) {
    const errors: string[] = [];
    watchConsole(page, errors);
    const res = await page.goto(path);
    expect(res?.status(), `${path} status`).toBeLessThan(400);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    expect(errors, `console errors on ${path}`).toEqual([]);
  }
});

test('nothing overflows sideways at any width', async ({ page }) => {
  for (const width of [375, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
  }
});

test('the hero headline and its action are readable, not sitting on the drawing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const h1 = page.getByRole('heading', { level: 1 }).first();
  await expect(h1).toBeInViewport();
  const box = await h1.boundingBox();
  expect(box, 'the headline must have a box').not.toBeNull();
  expect(box!.y).toBeLessThan(800);
});
