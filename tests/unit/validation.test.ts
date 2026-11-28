import { describe, it, expect } from 'vitest';
import {
  normalizePhone,
  whatsappUrl,
  enquirySchema,
  pageContentSchema,
  productSchema,
  safeUrl,
} from '../../src/lib/validation';
describe('Business phone safety', () => {
  it('never constructs WhatsApp links for the unconfirmed supplied number', () => {
    expect(normalizePhone('018064130069')).toBeNull();
    expect(whatsappUrl('018064130069')).toBeNull();
    expect(whatsappUrl('')).toBeNull();
  });
  it('normalizes valid local and international Bangladesh mobiles', () => {
    expect(normalizePhone('01812 345678')).toBe('+8801812345678');
    expect(normalizePhone('+8801812345678')).toBe('+8801812345678');
    expect(whatsappUrl('01812345678', 'Product A & B')).toContain('Product%20A%20%26%20B');
  });
});
describe('Untrusted content boundaries', () => {
  it.each([
    'javascript:alert(1)',
    '//evil.test',
    '/\\evil.test',
    'data:text/html,test',
    'https://',
    'https://user:password@example.invalid',
    '/\n/evil.test',
  ])('rejects unsafe URL %s', (url) => {
    expect(safeUrl.safeParse(url).success).toBe(false);
  });
  it('rejects unknown section types and scripts as links', () => {
    expect(pageContentSchema.safeParse({ sections: [{ id: 'bad', type: 'script' }] }).success).toBe(
      false,
    );
    expect(
      pageContentSchema.safeParse({
        sections: [{ id: 'bad', type: 'cta', href: 'javascript:alert(1)' }],
      }).success,
    ).toBe(false);
  });
  it('rejects honeypot entries and invalid visitor phone numbers', () => {
    const enquiry = {
      name: 'Test buyer',
      company: 'Test shop',
      phone: '01812345678',
      interest: 'Sandals',
      message: 'Please discuss wholesale requirements.',
      website: '',
    };
    expect(enquirySchema.safeParse(enquiry).success).toBe(true);
    expect(enquirySchema.safeParse({ ...enquiry, website: 'spam' }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...enquiry, phone: '018064130069' }).success).toBe(false);
  });
  it('requires a real price for visible pricing', () => {
    const p = {
      name: 'Test product',
      slug: 'test-product',
      sku: '',
      description: 'Test only',
      categoryId: 'test',
      status: 'DRAFT',
      featured: false,
      priceMode: 'SHOW',
      price: null,
      specifications: {},
      seoTitle: '',
      seoDescription: '',
      images: [],
    };
    expect(productSchema.safeParse(p).success).toBe(false);
    expect(productSchema.safeParse({ ...p, price: 125 }).success).toBe(true);
  });
});
