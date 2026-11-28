import { test, expect, Page, APIRequestContext } from '@playwright/test';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp') as typeof import('sharp').default;
const origin = process.env.E2E_BASE_URL || 'http://127.0.0.1:3100';
async function login(page: Page, editor = false) {
  await page.goto('/admin/login');
  await page
    .getByLabel('Email address')
    .fill(editor ? 'ctc-editor@example.invalid' : 'ctc-admin@example.invalid');
  await page
    .getByLabel('Password', { exact: true })
    .fill(process.env[editor ? 'E2E_EDITOR_PASSWORD' : 'E2E_ADMIN_PASSWORD']!);
  await page.getByRole('button', { name: 'Sign in securely' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}
async function get(api: APIRequestContext, resource: string) {
  const r = await api.get('/api/admin/' + resource);
  expect(r.ok(), await r.text()).toBe(true);
  return r.json();
}
async function save(api: APIRequestContext, resource: string, data: unknown) {
  const r = await api.post('/api/admin/' + resource, { headers: { origin }, data });
  expect(r.ok(), await r.text()).toBe(true);
  return r.json();
}
test('secure CMS publishing, media, products, enquiries and global settings', async ({
  page,
  context,
}) => {
  await login(page);
  const api = context.request;
  const pages = await get(api, 'pages');
  const home = pages.find((p: any) => p.slug === 'home');
  const originalSettings = await get(api, 'settings');
  const stamp = String(Date.now());
  let product: any;
  let category: any;
  try {
    await page.getByRole('button', { name: 'Pages & homepage', exact: true }).click();
    await page
      .getByRole('row')
      .filter({ hasText: /Home\s*home/ })
      .getByRole('button', { name: 'Edit', exact: true })
      .click();
    const hero = page
      .locator('details.section-editor')
      .filter({ has: page.locator('.section-type', { hasText: 'hero' }) });
    await hero.locator('summary').click();
    await hero.getByLabel('Heading', { exact: true }).fill('A published collection ' + stamp);
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Changes saved.');
    const visitor = await context.newPage();
    await visitor.goto('/');
    await expect(visitor.getByRole('heading', { level: 1 })).not.toContainText(stamp);
    await page.getByRole('button', { name: 'Publish page', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Changes published');
    await visitor.reload();
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(
      'A published collection ' + stamp,
    );
    const image = await sharp({
      create: { width: 1200, height: 800, channels: 3, background: '#9d7b48' },
    })
      .png()
      .toBuffer();
    const upload = await api.post('/api/admin/media', {
      headers: { origin },
      multipart: {
        alt: 'Test footwear photograph',
        tags: 'e2e',
        file: { name: 'test.png', mimeType: 'image/png', buffer: image },
      },
    });
    expect(upload.status(), await upload.text()).toBe(200);
    const media = await upload.json();
    const draft = structuredClone(home.draft);
    draft.sections[0].title = 'A published collection ' + stamp;
    draft.sections[0].image = media.url;
    draft.sections[0].mobileImage = media.url;
    draft.sections.find((s: any) => s.id === 'values').visible = false;
    draft.sections = [
      draft.sections[0],
      draft.sections.find((s: any) => s.id === 'cta'),
      ...draft.sections.filter((s: any) => !['hero', 'cta'].includes(s.id)),
    ];
    await save(api, 'pages', { ...home, draft, publish: true });
    await visitor.reload();
    await expect(visitor.locator('.hero img').first()).toHaveAttribute(
      'src',
      new RegExp(encodeURIComponent(media.url).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
    );
    await expect(visitor.locator('.features-section')).toHaveCount(0);
    await expect(visitor.locator('main>section').nth(1)).toHaveClass(/cta-section/);
    category = await save(api, 'categories', {
      name: 'Test footwear ' + stamp,
      slug: 'test-footwear-' + stamp,
      description: 'Integration test category',
      image: media.url,
      visible: true,
      featured: true,
      sortOrder: 20,
      seoTitle: 'Test category SEO',
      seoDescription: 'Test category description',
    });
    await visitor.goto('/products');
    await expect(
      visitor.getByRole('link', { name: category.name, exact: true }).first(),
    ).toBeVisible();
    product = await save(api, 'products', {
      name: 'Test collection ' + stamp,
      slug: 'test-collection-' + stamp,
      sku: 'TEST-' + stamp,
      description: 'A product created for automated workflow testing.',
      categoryId: category.id,
      status: 'PUBLISHED',
      featured: true,
      priceMode: 'ENQUIRY',
      price: null,
      specifications: { Material: 'Test material', Sizes: 'Test sizes' },
      seoTitle: 'Product SEO ' + stamp,
      seoDescription: 'Product test metadata',
      images: [
        { url: media.url, alt: 'Test product view one' },
        { url: media.url, alt: 'Test product view two' },
      ],
    });
    const productData = {
      ...product,
      images: [
        { url: media.url, alt: 'Test product view one' },
        { url: media.url, alt: 'Test product view two' },
      ],
    };
    await visitor.goto('/products?q=' + stamp);
    await expect(visitor.getByRole('heading', { name: product.name })).toBeVisible();
    await visitor.getByRole('heading', { name: product.name }).getByRole('link').click();
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(product.name);
    await expect(visitor).toHaveTitle('Product SEO ' + stamp + ' | CTC');
    await visitor.getByRole('button', { name: 'Show image 2' }).click();
    await expect(visitor.locator('.product-main-image img')).toHaveAttribute(
      'alt',
      'Test product view two',
    );
    await expect(visitor.getByText('Price on enquiry', { exact: true })).toBeVisible();
    await save(api, 'products', { ...productData, priceMode: 'SHOW', price: 1250 });
    await visitor.reload();
    await expect(visitor.locator('.product-price')).toContainText('1,250');
    await visitor.getByRole('link', { name: 'Send a product enquiry', exact: true }).click();
    await expect(visitor.getByLabel('Product or category interest')).toHaveValue(
      product.name + ' · ' + product.sku,
    );
    await visitor.getByLabel('Full name').fill('Test Buyer ' + stamp);
    await visitor.getByLabel('Company / shop name').fill('Test retailer');
    await visitor.getByLabel('Phone number', { exact: false }).fill('01812345678');
    await visitor
      .getByLabel('Your message')
      .fill('Please share details for this automated test enquiry.');
    await visitor.getByRole('button', { name: 'Send wholesale enquiry', exact: true }).click();
    await expect(visitor.getByRole('status')).toContainText('Your enquiry has been received');
    const enquiries = await get(api, 'enquiries?q=' + stamp);
    const enquiry = enquiries.rows[0];
    expect(enquiry.interest).toBe(product.name + ' · ' + product.sku);
    await save(api, 'enquiries', {
      id: enquiry.id,
      status: 'FOLLOW_UP',
      read: true,
      note: 'Internal follow-up test',
    });
    const detail = await get(api, 'enquiries?id=' + enquiry.id);
    expect(detail.notes[0].body).toBe('Internal follow-up test');
    expect(detail.status).toBe('FOLLOW_UP');
    await save(api, 'settings', {
      ...originalSettings,
      phone: '01812345678',
      whatsapp: '01812345678',
      footerDescription: 'Footer publication test ' + stamp,
    });
    await visitor.goto('/');
    await expect(visitor.locator('footer')).toContainText('Footer publication test ' + stamp);
    await expect(visitor.locator('footer a[href="tel:+8801812345678"]')).toHaveCount(1);
    await expect(visitor.locator('a[href^="https://wa.me/8801812345678"]').first()).toBeVisible();
    await save(api, 'pages', {
      ...home,
      draft: { ...home.draft, seoTitle: 'Homepage SEO ' + stamp },
      publish: true,
    });
    await visitor.reload();
    await expect(visitor).toHaveTitle('Homepage SEO ' + stamp + ' | CTC');
    await save(api, 'products', { ...productData, status: 'DRAFT' });
    await visitor.goto('/products/' + product.slug);
    await expect(visitor.getByRole('heading', { level: 1 })).toContainText('different path');
    await expect(visitor.locator('body')).not.toContainText('Internal follow-up test');
    const badUpload = await api.post('/api/admin/media', {
      headers: { origin },
      multipart: {
        alt: 'Invalid file',
        file: {
          name: 'bad.png',
          mimeType: 'image/png',
          buffer: Buffer.from('<script>alert(1)</script>'),
        },
      },
    });
    expect(badUpload.status()).toBe(400);
    const referenced = await api.delete('/api/admin/media', {
      headers: { origin },
      data: { id: media.id },
    });
    expect(referenced.status()).toBe(409);
    await visitor.close();
  } finally {
    await save(api, 'pages', { ...home, draft: home.published, publish: true });
    await save(api, 'settings', originalSettings);
    if (product)
      await api.delete('/api/admin/products', { headers: { origin }, data: { id: product.id } });
    if (category) await save(api, 'categories', { ...category, visible: false });
  }
});
test('unauthorized endpoints, CSRF and editor role boundaries', async ({
  page,
  request,
  context,
}) => {
  const health = await request.get('http://127.0.0.1:4100/health');
  expect(health.status()).toBe(200);
  const direct = await request.get('http://127.0.0.1:4100/api/admin/pages');
  expect(direct.status()).toBe(403);
  const corsDenied = await request.fetch('http://127.0.0.1:4100/api/admin/pages', {
    method: 'OPTIONS',
    headers: { origin: 'https://attacker.invalid' },
  });
  expect(corsDenied.status()).toBe(403);
  const corsAllowed = await request.fetch('http://127.0.0.1:4100/api/admin/pages', {
    method: 'OPTIONS',
    headers: { origin },
  });
  expect(corsAllowed.status()).toBe(204);
  expect(corsAllowed.headers()['access-control-allow-origin']).toBe(origin);
  expect(corsAllowed.headers()['access-control-allow-credentials']).toBe('true');
  for (const resource of [
    'overview',
    'pages',
    'products',
    'categories',
    'media',
    'enquiries',
    'settings',
    'users',
    'audit',
  ]) {
    const r = await request.get('/api/admin/' + resource);
    expect(r.status()).toBe(401);
  }
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).not.toContain('/privacy');
  expect(await sitemap.text()).not.toContain('/admin');
  await page.goto('/admin');
  await expect(page).toHaveURL('/admin/login');
  await login(page, true);
  for (const resource of ['settings', 'users', 'audit'])
    expect((await context.request.get('/api/admin/' + resource)).status()).toBe(403);
  expect(
    (
      await context.request.post('/api/admin/categories', {
        headers: { origin: 'https://attacker.invalid' },
        data: {},
      })
    ).status(),
  ).toBe(403);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL('/admin/login');
  expect((await context.request.get('/api/admin/enquiries')).status()).toBe(401);
});
test('public and admin layouts fit required screen widths and keyboard controls work', async ({
  page,
}) => {
  for (const width of [375, 390, 768, 1024, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ['/', '/about', '/products', '/gallery', '/contact']) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
    if (width === 375) {
      await page.goto('/');
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toHaveCount(0);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.screenshot({
    path: 'test-results/home-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.goto('/gallery');
  await page.locator('.gallery-item').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await login(page);
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: 'test-results/admin-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.screenshot({
    path: 'test-results/home-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
});

test('admin editors create real catalogue records and all navigation screens remain usable', async ({
  page,
  context,
}) => {
  await login(page);
  const stamp = String(Date.now());
  const media = await get(context.request, 'media');
  expect(media.length).toBeGreaterThan(0);
  let category: any, product: any;
  try {
    await page.getByRole('button', { name: 'Categories', exact: true }).click();
    await page.getByRole('button', { name: 'Add category', exact: true }).click();
    await page.getByLabel('Category name', { exact: true }).fill('UI category ' + stamp);
    await page
      .getByLabel('Description', { exact: true })
      .fill('Category created through the authenticated editor.');
    await page.getByLabel('Visible on website').check();
    await page.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Changes saved');
    category = (await get(context.request, 'categories')).find(
      (c: any) => c.name === 'UI category ' + stamp,
    );
    expect(category).toBeTruthy();
    await page.getByRole('button', { name: 'Products', exact: true }).click();
    await page.getByRole('button', { name: 'Add product', exact: true }).click();
    await page.getByLabel('Product name', { exact: true }).fill('UI product ' + stamp);
    await page.getByLabel('Category', { exact: true }).selectOption(category.id);
    await page
      .getByLabel('Description', { exact: true })
      .fill('Product created through the authenticated editor.');
    await page.getByLabel('Status', { exact: true }).selectOption('PUBLISHED');
    for (let i = 1; i <= 2; i++) {
      await page.getByRole('button', { name: 'Add photograph', exact: true }).click();
      await page.getByLabel('Photo ' + i, { exact: true }).fill(media[0].url);
      await page
        .getByLabel('Image alt text', { exact: true })
        .nth(i - 1)
        .fill('Editor test photograph ' + i);
    }
    await page.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Changes saved');
    product = (await get(context.request, 'products?q=' + stamp)).find(
      (p: any) => p.name === 'UI product ' + stamp,
    );
    expect(product.images).toHaveLength(2);
    const visitor = await context.newPage();
    await visitor.goto('/products/' + product.slug);
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(product.name);
    await visitor.close();
    for (const label of [
      'Dashboard',
      'Pages & homepage',
      'Products',
      'Categories',
      'Gallery',
      'Media library',
      'Wholesale enquiries',
      'Business & site settings',
      'Users & roles',
      'Audit logs',
    ]) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'We couldn’t load this page.' })).toHaveCount(
        0,
      );
    }
  } finally {
    if (product)
      await context.request.delete('/api/admin/products', {
        headers: { origin },
        data: { id: product.id },
      });
    if (category) await save(context.request, 'categories', { ...category, visible: false });
  }
});
