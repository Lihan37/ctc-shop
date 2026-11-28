import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { pageContentSchema, settingsSchema } from '../src/lib/validation';
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const photos = {
  hero: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=2000&q=85',
  casual:
    'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1000&q=85',
  formal:
    'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=1000&q=85',
  sandals:
    'https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=1000&q=85',
  kids: 'https://images.unsplash.com/photo-1514989940723-e8e51635b782?auto=format&fit=crop&w=1000&q=85',
};
async function main() {
  const data = settingsSchema.parse({
    company: 'Central Trading Corporation',
    description:
      'Footwear importing, wholesale trading, and bulk supply in Chattogram, Bangladesh.',
    phone: '018064130069',
    whatsapp: '',
    address:
      'Room No 96 & 97 (1st floor)\nNupur Market\n86, Station Road\nReazuddin Bazar\nChattogram, Bangladesh',
    facebook: 'https://www.facebook.com/profile.php?id=61594198565863',
    mapUrl: '',
    logo: '/brand/ctc-logo.webp',
    favicon: '/brand/ctc-icon.png',
    openingHours: '',
    footerDescription:
      'Connecting footwear collections with the businesses that bring them to everyday life. Based in Chattogram. Focused on wholesale.',
    announcement: {
      enabled: true,
      text: 'For retailers, resellers & wholesale buyers',
      href: '/contact',
      style: 'dark',
    },
    navigation: [
      { label: 'Home', href: '/' },
      { label: 'About CTC', href: '/about' },
      { label: 'Collection', href: '/products' },
      { label: 'Categories', href: '/products#categories' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Contact', href: '/contact' },
    ],
    footerLinks: [
      { label: 'Our company', href: '/about' },
      { label: 'The collection', href: '/products' },
      { label: 'Wholesale enquiries', href: '/contact' },
      { label: 'Privacy', href: '/privacy' },
    ],
  });
  await db.siteSettings.upsert({
    where: { id: 'global' },
    create: { id: 'global', data },
    update: {},
  });
  for (const [i, name] of [
    'Slippers',
    'Gumboots',
    'Sandals',
    'Casual Shoes',
    'Formal Shoes',
    'Kids Footwear',
  ].entries()) {
    const slug = name.toLowerCase().replaceAll(' ', '-');
    await db.category.upsert({
      where: { slug },
      create: {
        slug,
        name,
        description: `Discuss ${name.toLowerCase()} sourcing and wholesale requirements with our team.`,
        image: ['Gumboots', 'Kids Footwear'].includes(name)
          ? ''
          : photos[
              name === 'Casual Shoes' ? 'casual' : name === 'Formal Shoes' ? 'formal' : 'sandals'
            ],
        visible: true,
        featured: i > 1,
        sortOrder: i,
      },
      update: {},
    });
  }
  const home = pageContentSchema.parse({
    seoTitle: 'Central Trading Corporation | Footwear Import & Wholesale',
    seoDescription:
      'Explore footwear categories and discuss wholesale sourcing with Central Trading Corporation in Chattogram, Bangladesh.',
    sections: [
      {
        id: 'hero',
        type: 'hero',
        eyebrow: 'FOOTWEAR IMPORT & WHOLESALE',
        title: 'A considered collection.\nA lasting connection.',
        body: 'Footwear for every day. A wholesale partner for what comes next. Discover Central Trading Corporation, Chattogram.',
        image: photos.hero,
        mobileImage: photos.hero,
        overlay: 0.38,
        button: 'Explore the collection',
        href: '/products',
        secondaryButton: 'Wholesale enquiries',
        secondaryHref: '/contact',
      },
      {
        id: 'intro',
        type: 'textImage',
        caption: 'COLLECTION INSPIRATION',
        eyebrow: 'ROOTED IN CHATTOGRAM. CONNECTED THROUGH TRADE.',
        title: 'Good business begins\nwith the right partner.',
        body: 'Central Trading Corporation brings footwear importing, wholesale trading and bulk supply together. From our base in Reazuddin Bazar, we work with retailers and wholesale buyers to discuss the collections their businesses need.',
        image: photos.casual,
        button: 'Meet CTC',
        href: '/about',
      },
      {
        id: 'categories',
        type: 'categories',
        caption: 'Reference photography. Product availability is confirmed by enquiry.',
        eyebrow: 'THE COLLECTION',
        title: 'Different steps.\nOne destination.',
        body: 'Explore our footwear categories and start a conversation about your next collection.',
        button: 'View all categories',
        href: '/products',
      },
      {
        id: 'featured',
        type: 'products',
        eyebrow: 'SELECTED FOR YOUR BUSINESS',
        title: 'Explore the latest additions.',
        body: 'Product listings are being prepared. Contact our team to discuss the current range.',
      },
      {
        id: 'values',
        type: 'features',
        eyebrow: 'THE CTC APPROACH',
        title: 'Built around your business.',
        items: [
          {
            title: 'Footwear sourcing',
            body: 'Tell us what your customers need. Start a direct conversation about your sourcing requirements.',
            icon: 'globe',
          },
          {
            title: 'Wholesale focus',
            body: 'An enquiry-led approach for retailers, resellers and bulk buyers.',
            icon: 'package',
          },
          {
            title: 'A considered range',
            body: 'Explore everyday, casual, formal and functional footwear categories.',
            icon: 'layers',
          },
          {
            title: 'A direct conversation',
            body: 'Connect with our team to discuss products, quantities and availability.',
            icon: 'message',
          },
        ],
      },
      {
        id: 'gallery',
        type: 'gallery',
        eyebrow: 'A CLOSER LOOK',
        title: 'Made for everyday possibilities.',
        body: 'Visual inspiration across the world of footwear. Reference photography; actual product availability is confirmed by enquiry.',
        button: 'Explore the gallery',
        href: '/gallery',
      },
      {
        id: 'cta',
        type: 'cta',
        eyebrow: 'LET’S DO BUSINESS',
        title: 'Your next collection\nstarts with a conversation.',
        body: 'Tell us about your shop, your customers and the footwear you are looking for.',
        button: 'Send a wholesale enquiry',
        href: '/contact',
      },
      {
        id: 'contact',
        type: 'contact',
        eyebrow: 'FIND CENTRAL TRADING CORPORATION',
        title: 'At the heart of\nChattogram’s trading community.',
      },
    ],
  });
  const about = pageContentSchema.parse({
    heroTitle: 'Trade built on\nhuman connections.',
    subtitle: 'Central Trading Corporation · Chattogram, Bangladesh',
    bannerImage: photos.hero,
    seoTitle: 'About CTC | Central Trading Corporation',
    seoDescription:
      'Learn about our footwear importing, wholesale trading and bulk supply business in Chattogram.',
    sections: [
      {
        id: 'story',
        type: 'textImage',
        eyebrow: 'OUR COMPANY',
        title: 'Footwear. Wholesale.\nA shared way forward.',
        body:
          data.description +
          ' Our business is based at Nupur Market in Reazuddin Bazar. We welcome enquiries from shops, retailers and wholesale buyers looking to discuss footwear sourcing and bulk requirements.',
        image: photos.casual,
      },
      {
        id: 'focus',
        type: 'features',
        title: 'How we work',
        items: [
          {
            title: 'Understand the requirement',
            body: 'Tell us about your product interests, preferred styles and estimated quantity.',
            icon: 'message',
          },
          {
            title: 'Discuss the collection',
            body: 'Our team can discuss current products and wholesale availability directly.',
            icon: 'layers',
          },
          {
            title: 'Plan the next step',
            body: 'Confirm specifications and commercial details with the team before placing an order.',
            icon: 'package',
          },
        ],
      },
      { id: 'categories', type: 'categories', title: 'Find your category.' },
      {
        id: 'cta',
        type: 'cta',
        title: 'Let’s talk about your business.',
        button: 'Contact our team',
        href: '/contact',
      },
    ],
  });
  const pages = [
    { slug: 'home', title: 'Home', draft: home },
    { slug: 'about', title: 'About CTC', draft: about },
    ...['products', 'gallery', 'contact', 'privacy'].map((slug) => ({
      slug,
      title: slug[0].toUpperCase() + slug.slice(1),
      draft: pageContentSchema.parse({
        heroTitle: (
          {
            products: 'The right collection.\nFor your next chapter.',
            gallery: 'A world of footwear.\nA closer look.',
            contact: 'Good business starts\nwith a conversation.',
            privacy: 'Your enquiry.\nHandled with care.',
          } as Record<string, string>
        )[slug],
        subtitle: (
          {
            products: 'Browse by category, discover the range and enquire directly with our team.',
            gallery: 'Footwear inspiration and collection photography.',
            contact:
              'Tell us what you’re looking for. Our team in Chattogram is here to discuss your wholesale requirements.',
            privacy:
              'We use information submitted through this website to respond to business enquiries.',
          } as Record<string, string>
        )[slug],
        seoTitle: `${slug[0].toUpperCase() + slug.slice(1)} | Central Trading Corporation`,
        seoDescription: data.description,
        sections:
          slug === 'privacy'
            ? [
                {
                  id: 'privacy',
                  type: 'richText',
                  title: 'Privacy notice — draft for review',
                  body: 'When you submit an enquiry, we store your name, business name, phone number, optional email, product interests and message to respond to your request. Access is restricted to authorized staff. The site uses an essential session cookie for staff sign-in. No visitor analytics are enabled by default. Contact the business at the address shown on this website to discuss your information. Retention periods and the final privacy policy must be reviewed by the business before launch.',
                },
              ]
            : [],
      }),
    })),
  ];
  for (const p of pages)
    await db.page.upsert({
      where: { slug: p.slug },
      create: { ...p, published: p.draft, status: p.slug === 'privacy' ? 'DRAFT' : 'PUBLISHED' },
      update: {},
    });
  for (const [i, [key, url]] of Object.entries(photos).entries())
    await db.galleryItem.upsert({
      where: { id: `reference-${key}` },
      create: {
        id: `reference-${key}`,
        url,
        alt: `Footwear reference photography: ${key === 'kids' ? 'sports' : key}`,
        caption: 'Reference photography · availability confirmed on enquiry',
        category: 'Inspiration',
        visible: true,
        featured: key !== 'hero',
        sortOrder: i,
      },
      update: {},
    });
  console.log(
    'Seed complete. No products, credentials or business claims were fabricated. Reference photography is labeled.',
  );
}
main().finally(() => db.$disconnect());
