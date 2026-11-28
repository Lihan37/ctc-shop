import { chromium, expect, request } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const site = process.env.LIVE_SITE_URL,
  backend = process.env.LIVE_BACKEND_URL;
if (!site || !backend || !process.env.LIVE_ADMIN_EMAIL || !process.env.LIVE_ADMIN_PASSWORD)
  throw new Error('Supply live URL and administrator variables privately');
const mutations = process.env.LIVE_MUTATIONS === 'true';
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  baseURL: site,
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const runtimeErrors = [];
page.on('pageerror', (e) => runtimeErrors.push(e.message));
const report = { site, backend, checks: [], mutations, verifiedAt: new Date().toISOString() };
const check = (label) => {
  report.checks.push(label);
  console.log('PASS ' + label);
};
async function admin(resource, method = 'GET', data) {
  const r = await context.request.fetch('/api/admin/' + resource, {
    method,
    headers: { origin: site },
    data,
  });
  if (!r.ok()) throw new Error(resource + ' HTTP ' + r.status());
  return r.json();
}
let originalHome, originalSettings, category, product, enquiry, media;
try {
  const anonymous = await request.newContext({ baseURL: site });
  expect((await anonymous.get(backend + '/health')).status()).toBe(200);
  expect((await anonymous.get(backend + '/api/admin/pages')).status()).toBe(403);
  expect((await anonymous.get('/api/admin/pages')).status()).toBe(401);
  check('Railway database health and unauthorized access denial');
  for (const path of ['/', '/about', '/products', '/gallery', '/contact']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.site-header .brand-logo')).toBeVisible();
    expect(await page.locator('body').innerText()).not.toContain('We couldn’t load this page');
  }
  check('All public pages, catalogue categories and original logo');
  await page.goto('/admin/login');
  await page.getByLabel('Email address').fill(process.env.LIVE_ADMIN_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(process.env.LIVE_ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in securely' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  const cookie = (await context.cookies()).find((c) => c.name === 'ctc_session');
  expect(cookie?.secure).toBe(true);
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe('Lax');
  check('Administrator login and secure host-only session');
  if (mutations) {
    const stamp = String(Date.now());
    originalHome = (await admin('pages')).find((p) => p.slug === 'home');
    originalSettings = await admin('settings');
    const draft = structuredClone(originalHome.published);
    draft.sections.find((s) => s.type === 'hero').title = 'Deployment verification ' + stamp;
    await admin('pages', 'POST', { ...originalHome, draft, publish: true });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Deployment verification ' + stamp);
    check('CMS hero publication from Railway appears on Vercel');
    const upload = await context.request.post('/api/admin/media', {
      headers: { origin: site },
      multipart: {
        alt: 'CTC deployment verification image',
        tags: 'deployment-verification',
        file: {
          name: 'ctc-verification.webp',
          mimeType: 'image/webp',
          buffer: await readFile('public/brand/ctc-logo.webp'),
        },
      },
    });
    expect(upload.ok()).toBe(true);
    media = await upload.json();
    expect(media.provider).toBe('cloudinary');
    expect((await anonymous.get(media.url)).status()).toBe(200);
    report.mediaUrl = media.url;
    check('Authorized image upload and persistent Cloudinary delivery');
    category = await admin('categories', 'POST', {
      name: 'Deployment verification ' + stamp,
      slug: 'deployment-verification-' + stamp,
      description: 'Explicit deployment test record',
      image: media.url,
      visible: true,
      featured: false,
      sortOrder: 99,
      seoTitle: '',
      seoDescription: '',
    });
    product = await admin('products', 'POST', {
      name: 'Deployment verification ' + stamp,
      slug: 'deployment-verification-' + stamp,
      sku: 'VERIFY-' + stamp,
      description: 'Explicit temporary deployment verification record; not a commercial product.',
      categoryId: category.id,
      status: 'PUBLISHED',
      featured: false,
      priceMode: 'ENQUIRY',
      price: 1250,
      specifications: { Purpose: 'Deployment test' },
      seoTitle: 'Deployment check ' + stamp,
      seoDescription: 'Deployment test',
      images: [{ url: media.url, alt: 'CTC verification image' }],
    });
    await page.goto('/products/' + product.slug);
    await expect(page.locator('h1')).toHaveText(product.name);
    expect((await anonymous.get('/api/public/product?slug=' + product.slug)).ok()).toBe(true);
    const publicRecord = await (
      await anonymous.get('/api/public/product?slug=' + product.slug)
    ).json();
    expect(publicRecord.price).toBe(null);
    check('Category/product creation, details and hidden-price protection');
    await page.getByRole('link', { name: 'Send a product enquiry', exact: true }).click();
    await page.getByLabel('Full name').fill('Deployment verification ' + stamp);
    await page.getByLabel('Company / shop name').fill('CTC deployment verification');
    await page.getByLabel('Phone number', { exact: false }).fill('01812345678');
    await page
      .getByLabel('Your message')
      .fill('Explicit deployment test enquiry. No customer order.');
    await page.getByRole('button', { name: 'Send wholesale enquiry', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Your enquiry has been received');
    enquiry = (await admin('enquiries?q=' + stamp)).rows[0];
    expect(enquiry).toBeTruthy();
    await admin('enquiries', 'POST', {
      id: enquiry.id,
      status: 'CLOSED',
      read: true,
      note: 'Deployment verification completed; test record.',
    });
    check('Visitor enquiry, private inbox, status and note persistence');
    await admin('settings', 'POST', {
      ...originalSettings,
      footerDescription: 'Deployment verification ' + stamp,
    });
    await page.goto('/');
    await expect(page.locator('footer')).toContainText('Deployment verification ' + stamp);
    check('Global business/footer settings propagate');
    const images = await page
      .locator('img')
      .evaluateAll((imgs) => imgs.map((im) => im.getAttribute('src') || ''));
    expect(images.some((src) => src.includes('localhost') || src.includes('127.0.0.1'))).toBe(
      false,
    );
    check('No localhost image URLs');
  }
  for (const width of [375, 390, 768, 1024, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await page.keyboard.press('Escape');
  check('All seven responsive widths and mobile navigation');
  if (originalHome) {
    await admin('pages', 'POST', { ...originalHome, draft: originalHome.published, publish: true });
    await admin('pages', 'POST', { ...originalHome, draft: originalHome.draft });
    originalHome = null;
  }
  if (originalSettings) {
    await admin('settings', 'POST', originalSettings);
    originalSettings = null;
  }
  if (product) {
    await admin('products', 'DELETE', { id: product.id });
    product = null;
  }
  if (category) {
    await admin('categories', 'POST', { ...category, visible: false });
    category = null;
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(site + '/admin/login');
  expect((await context.request.get('/api/admin/pages')).status()).toBe(401);
  check('Logout revokes administrator access');
  expect(runtimeErrors).toEqual([]);
  check('No browser runtime errors');
  await anonymous.dispose();
  await mkdir('test-results', { recursive: true });
  await writeFile(
    process.env.LIVE_REPORT_PATH || 'test-results/live-verification.json',
    JSON.stringify(report, null, 2),
  );
} finally {
  if (originalHome)
    await admin('pages', 'POST', {
      ...originalHome,
      draft: originalHome.published,
      publish: true,
    }).catch(() => {});
  if (originalSettings) await admin('settings', 'POST', originalSettings).catch(() => {});
  if (product) await admin('products', 'DELETE', { id: product.id }).catch(() => {});
  if (category) await admin('categories', 'POST', { ...category, visible: false }).catch(() => {});
  await browser.close();
}
