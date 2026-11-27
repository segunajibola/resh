/**
 * DEVELOPMENT SEED DATA — not used once Supabase is connected (Phase 3).
 *
 * Realistic demonstration catalogue so the storefront can be designed and
 * tested before real inventory exists. The same records become the SQL seed
 * in Phase 3. "Maison Lune" and "Atelier Noor" are fictional houses used to
 * exercise the brand filter.
 *
 * Images are generated still-life illustrations (scripts/generate-demo-art.mts)
 * in public/demo. Replace them by uploading real photos in the admin.
 *
 * Keep this file free of "@/" imports — the art generator script imports it
 * directly with Node.
 */
import type {
  Brand,
  Category,
  Collection,
  Gender,
  Product,
  ProductVariant,
  Review,
  StoreSettings,
  Testimonial,
} from "../../types/catalog";

const naira = (amount: number) => amount * 100;

/* ---------------- Brands & categories ---------------- */

export const brands: Brand[] = [
  { id: "b-resh", slug: "resh", name: "RESH" },
  { id: "b-lune", slug: "maison-lune", name: "Maison Lune" },
  { id: "b-noor", slug: "atelier-noor", name: "Atelier Noor" },
];

export const categories: Category[] = [
  {
    id: "c-oils",
    slug: "perfume-oils",
    name: "Perfume Oils",
    singular: "Perfume oil",
    description:
      "Concentrated, alcohol-free oils that sit close to the skin and last from morning into evening.",
  },
  {
    id: "c-mists",
    slug: "body-mists",
    name: "Body Mists",
    singular: "Body mist",
    description: "Light, luminous veils of scent for hair, skin and fabric — made for layering.",
  },
  {
    id: "c-sprays",
    slug: "body-sprays",
    name: "Body Sprays",
    singular: "Body spray",
    description: "Fresh, confident everyday sprays with lasting projection.",
  },
];

const brand = (slug: string) => brands.find((b) => b.slug === slug)!;
const category = (slug: string) => categories.find((c) => c.slug === slug)!;

/* ---------------- Art direction for generated images ---------------- */

/** Colour of the liquid / bottle and the backdrop tone for each product's image. */
export type ArtSpec = { liquid: string; backdrop: "cream" | "sand" | "ivory" };

export const demoArt: Record<string, ArtSpec> = {};

/* ---------------- Products ---------------- */

type Seed = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  gender: Gender;
  tagline: string;
  description: string;
  notes: Product["notes"];
  variants: Array<[label: string, priceNaira: number, stock: number, compareAtNaira?: number]>;
  featured?: boolean;
  bestSeller?: boolean;
  salesCount: number;
  daysAgo: number;
  collections?: string[];
  art: ArtSpec;
};

const seeds: Seed[] = [
  // ---- Perfume oils ----
  {
    slug: "oud-noir",
    name: "Oud Noir",
    brand: "resh",
    category: "perfume-oils",
    gender: "unisex",
    tagline: "Smoked oud, saffron and a whisper of rose.",
    description:
      "Our signature. Oud Noir opens with saffron's warm glow before settling into a dark, resinous heart of agarwood and supple leather. A trail of amber and musk keeps it close to the skin for hours — intimate, assured and unmistakably yours.",
    notes: { top: ["Saffron", "Pink pepper"], heart: ["Oud", "Damask rose", "Leather"], base: ["Amber", "Musk", "Patchouli"] },
    variants: [["3ml", 9500, 24], ["6ml", 16000, 18], ["12ml", 28000, 6]],
    featured: true,
    bestSeller: true,
    salesCount: 412,
    daysAgo: 120,
    collections: ["the-oud-edit"],
    art: { liquid: "#4a2e1c", backdrop: "sand" },
  },
  {
    slug: "velvet-rose",
    name: "Velvet Rose",
    brand: "resh",
    category: "perfume-oils",
    gender: "women",
    tagline: "Turkish rose wrapped in soft musk.",
    description:
      "A rose for those who find roses predictable. Lychee and bergamot lift a heart of Turkish rose and peony, while cedar and clean musk give it a velvety, modern finish that lingers on scarves and skin alike.",
    notes: { top: ["Lychee", "Bergamot"], heart: ["Turkish rose", "Peony"], base: ["White musk", "Cedarwood"] },
    variants: [["3ml", 8500, 30], ["6ml", 14500, 22], ["12ml", 25000, 0]],
    featured: true,
    bestSeller: true,
    salesCount: 365,
    daysAgo: 95,
    art: { liquid: "#a8585f", backdrop: "cream" },
  },
  {
    slug: "amber-dusk",
    name: "Amber Dusk",
    brand: "resh",
    category: "perfume-oils",
    gender: "unisex",
    tagline: "Golden amber, cardamom and vanilla.",
    description:
      "The last light of an Abuja evening, bottled. Green cardamom sparkles over a glowing core of amber and labdanum, drying down to vanilla and benzoin — warm, enveloping and endlessly wearable.",
    notes: { top: ["Cardamom", "Mandarin"], heart: ["Amber", "Labdanum"], base: ["Vanilla", "Benzoin", "Tonka"] },
    variants: [["3ml", 8000, 40], ["6ml", 13500, 26], ["12ml", 24000, 9]],
    bestSeller: true,
    salesCount: 298,
    daysAgo: 70,
    art: { liquid: "#a2621f", backdrop: "cream" },
  },
  {
    slug: "white-musk-silk",
    name: "White Musk Silk",
    brand: "resh",
    category: "perfume-oils",
    gender: "women",
    tagline: "Clean skin, soft iris, cashmere warmth.",
    description:
      "A second-skin scent. Pear and powdery iris drift over a cloud of white musk and cashmere wood — quiet, polished and perfect for the office, the mosque or a long-haul flight.",
    notes: { top: ["Pear", "Aldehydes"], heart: ["Iris", "White musk"], base: ["Cashmere wood", "Ambrette"] },
    variants: [["3ml", 7500, 35], ["6ml", 12500, 28]],
    salesCount: 188,
    daysAgo: 12,
    art: { liquid: "#e4d8c3", backdrop: "sand" },
  },
  {
    slug: "sandal-royale",
    name: "Sandal Royale",
    brand: "resh",
    category: "perfume-oils",
    gender: "men",
    tagline: "Creamy sandalwood, vetiver and tonka.",
    description:
      "Creamy Mysore-style sandalwood is sharpened with pink pepper and grounded by smoky vetiver. Tonka bean rounds the base into something smooth and distinguished.",
    notes: { top: ["Pink pepper", "Elemi"], heart: ["Sandalwood", "Vetiver"], base: ["Tonka bean", "Cedar"] },
    variants: [["3ml", 9000, 20], ["6ml", 15500, 14], ["12ml", 27000, 4]],
    featured: true,
    salesCount: 241,
    daysAgo: 40,
    art: { liquid: "#7d5a2e", backdrop: "cream" },
  },
  {
    slug: "saffron-nights",
    name: "Saffron Nights",
    brand: "maison-lune",
    category: "perfume-oils",
    gender: "unisex",
    tagline: "Saffron, jasmine sambac and dark oud.",
    description:
      "An opulent evening oil. Threads of saffron and jasmine sambac unfold over a smoky base of oud and incense — rich, nocturnal and made for celebrations.",
    notes: { top: ["Saffron"], heart: ["Jasmine sambac", "Incense"], base: ["Oud", "Amberwood"] },
    variants: [["6ml", 18500, 10], ["12ml", 32000, 3]],
    salesCount: 132,
    daysAgo: 5,
    collections: ["the-oud-edit"],
    art: { liquid: "#6e2f18", backdrop: "sand" },
  },

  // ---- Body mists ----
  {
    slug: "vanilla-cashmere-mist",
    name: "Vanilla Cashmere",
    brand: "resh",
    category: "body-mists",
    gender: "women",
    tagline: "Whipped vanilla over soft woods.",
    description:
      "A cosy, comforting mist of Madagascan vanilla, toasted almond and cashmere wood. Spritz over hair and clothing for a soft, sweet trail through the day.",
    notes: { top: ["Almond"], heart: ["Vanilla orchid"], base: ["Cashmere wood", "Musk"] },
    variants: [["100ml", 12000, 30], ["250ml", 21000, 16]],
    bestSeller: true,
    salesCount: 330,
    daysAgo: 85,
    art: { liquid: "#eccfa6", backdrop: "cream" },
  },
  {
    slug: "coconut-breeze-mist",
    name: "Coconut Breeze",
    brand: "atelier-noor",
    category: "body-mists",
    gender: "women",
    tagline: "Coconut milk, sea salt and frangipani.",
    description:
      "Lagos weekends at the beach. Creamy coconut milk meets salty air and sun-warmed frangipani in a breezy mist made for heat and humidity.",
    notes: { top: ["Sea salt", "Lime"], heart: ["Frangipani", "Coconut milk"], base: ["Driftwood"] },
    variants: [["250ml", 15000, 22]],
    salesCount: 154,
    daysAgo: 20,
    art: { liquid: "#efe4d2", backdrop: "sand" },
  },
  {
    slug: "fig-cedar-mist",
    name: "Fig & Cedar",
    brand: "resh",
    category: "body-mists",
    gender: "unisex",
    tagline: "Green fig leaf and dry cedarwood.",
    description:
      "Crushed fig leaves and milky fig flesh over a clean cedar base. Fresh without being sporty — a mist anyone can wear, anywhere.",
    notes: { top: ["Fig leaf", "Bergamot"], heart: ["Fig", "Violet leaf"], base: ["Cedarwood", "Musk"] },
    variants: [["100ml", 11500, 18], ["250ml", 20000, 0]],
    featured: true,
    salesCount: 176,
    daysAgo: 8,
    art: { liquid: "#c3b58b", backdrop: "cream" },
  },
  {
    slug: "peony-blush-mist",
    name: "Peony Blush",
    brand: "resh",
    category: "body-mists",
    gender: "women",
    tagline: "Pink peony and dewy pear.",
    description:
      "Bright, petal-soft and joyful. Peony, pear and a hint of raspberry sit on a clean musk base — the perfect finishing touch after a shower.",
    notes: { top: ["Pear", "Raspberry"], heart: ["Peony", "Rose petals"], base: ["Clean musk"] },
    variants: [["100ml", 11000, 0], ["250ml", 19500, 0]],
    salesCount: 210,
    daysAgo: 150,
    art: { liquid: "#e3b9b7", backdrop: "sand" },
  },
  {
    slug: "neroli-bloom-mist",
    name: "Neroli Bloom",
    brand: "maison-lune",
    category: "body-mists",
    gender: "unisex",
    tagline: "Orange blossom, neroli and white tea.",
    description:
      "Sunlit orange blossom and neroli over a delicate base of white tea and musk — clean, uplifting and endlessly refreshing.",
    notes: { top: ["Neroli", "Petitgrain"], heart: ["Orange blossom"], base: ["White tea", "Musk"] },
    variants: [["250ml", 17500, 12]],
    salesCount: 98,
    daysAgo: 3,
    art: { liquid: "#ecdca9", backdrop: "cream" },
  },

  // ---- Body sprays ----
  {
    slug: "black-vetiver-spray",
    name: "Black Vetiver",
    brand: "resh",
    category: "body-sprays",
    gender: "men",
    tagline: "Smoky vetiver, black pepper and leather.",
    description:
      "Deep, dry and polished. Black pepper and grapefruit give way to smoky Haitian vetiver and soft leather — an everyday spray with evening presence.",
    notes: { top: ["Black pepper", "Grapefruit"], heart: ["Vetiver"], base: ["Leather", "Cedar"] },
    variants: [["200ml", 9500, 40]],
    bestSeller: true,
    salesCount: 380,
    daysAgo: 110,
    art: { liquid: "#2f2c27", backdrop: "sand" },
  },
  {
    slug: "aqua-cedar-spray",
    name: "Aqua Cedar",
    brand: "atelier-noor",
    category: "body-sprays",
    gender: "men",
    tagline: "Marine accord, cedar and mint.",
    description:
      "Cool marine notes and fresh mint over Atlas cedar. Crisp and energetic — made for hot afternoons and the gym bag.",
    notes: { top: ["Mint", "Marine accord"], heart: ["Geranium"], base: ["Atlas cedar", "Ambroxan"] },
    variants: [["200ml", 8500, 32]],
    salesCount: 205,
    daysAgo: 60,
    art: { liquid: "#5d6b70", backdrop: "cream" },
  },
  {
    slug: "citrus-rush-spray",
    name: "Citrus Rush",
    brand: "resh",
    category: "body-sprays",
    gender: "unisex",
    tagline: "Bergamot, lime and vetiver.",
    description:
      "A burst of Calabrian bergamot, lime and ginger with a clean vetiver finish. Bright, sharp and instantly refreshing.",
    notes: { top: ["Bergamot", "Lime", "Ginger"], heart: ["Neroli"], base: ["Vetiver"] },
    variants: [["200ml", 8000, 28]],
    salesCount: 144,
    daysAgo: 15,
    art: { liquid: "#b4a46a", backdrop: "sand" },
  },
  {
    slug: "midnight-oud-spray",
    name: "Midnight Oud",
    brand: "resh",
    category: "body-sprays",
    gender: "men",
    tagline: "Oud, incense and dark rum.",
    description:
      "Oud and incense with a dash of dark rum and tobacco leaf. Bold, warm and long-lasting — RESH's evening signature in an easy everyday spray.",
    notes: { top: ["Dark rum", "Cinnamon"], heart: ["Oud", "Incense"], base: ["Tobacco", "Amber"] },
    variants: [["200ml", 11000, 19, 13000]],
    featured: true,
    salesCount: 260,
    daysAgo: 30,
    collections: ["the-oud-edit"],
    art: { liquid: "#3b2418", backdrop: "cream" },
  },
  {
    slug: "soft-petal-spray",
    name: "Soft Petal",
    brand: "resh",
    category: "body-sprays",
    gender: "women",
    tagline: "Freesia, jasmine and powdery musk.",
    description:
      "Light and floral with freesia, jasmine and a cloud of powdery musk. Fresh enough for every day, soft enough to layer with any RESH oil.",
    notes: { top: ["Freesia"], heart: ["Jasmine", "Lily of the valley"], base: ["Powdery musk"] },
    variants: [["200ml", 7500, 0]],
    salesCount: 120,
    daysAgo: 45,
    art: { liquid: "#d8c3c6", backdrop: "sand" },
  },
];

/** Fixed reference date so demo "newest" ordering is stable between builds. */
const SEED_NOW = Date.UTC(2026, 10, 25);

function buildVariants(slug: string, rows: Seed["variants"]): ProductVariant[] {
  return rows.map(([label, price, stock, compareAt]) => ({
    id: `${slug}-${label}`,
    sku: `${slug}-${label}`.toUpperCase(),
    label,
    priceMinor: naira(price),
    compareAtMinor: compareAt ? naira(compareAt) : null,
    stock,
  }));
}

/* ---------------- Reviews ---------------- */

const reviewSeeds: Array<[slug: string, name: string, rating: number, title: string, body: string, daysAgo: number, verified: boolean]> = [
  ["oud-noir", "Chidinma O.", 5, "My new signature", "I get compliments every single time I wear it. Two dabs last the whole day — a little goes a long way.", 10, true],
  ["oud-noir", "Ibrahim S.", 5, "Smooth, not harsh", "I've tried many ouds that are too sharp. This one is smooth and warm. Delivery to Kaduna was quick too.", 24, true],
  ["oud-noir", "Tolu A.", 4, "Beautiful but strong", "Gorgeous scent. It's strong for daytime so I wear it in the evenings.", 41, false],
  ["velvet-rose", "Aisha M.", 5, "Not your grandmother's rose", "Fresh and modern. My husband keeps asking what I'm wearing.", 6, true],
  ["velvet-rose", "Funmi B.", 4, "Lovely everyday rose", "Soft and pretty. I'd love an even bigger size.", 33, true],
  ["amber-dusk", "Emeka N.", 5, "Warm and cosy", "Perfect for harmattan evenings. The vanilla dry-down is beautiful.", 14, true],
  ["sandal-royale", "Kunle F.", 5, "Classy", "Smells expensive. My go-to for meetings.", 9, true],
  ["vanilla-cashmere-mist", "Zainab Y.", 5, "Smells like dessert in the best way", "I spray it on my hair and scarf. Lasts longer than I expected for a mist.", 18, true],
  ["black-vetiver-spray", "David E.", 4, "Great value", "Clean and masculine. Lasts about 6 hours on me.", 21, true],
  ["fig-cedar-mist", "Ngozi K.", 5, "So fresh", "Unusual and fresh — I've never smelled anything like it in Abuja.", 4, false],
];

export const reviews: Review[] = reviewSeeds.map(([slug, authorName, rating, title, body, daysAgo, verified], i) => ({
  id: `r-${i + 1}`,
  productId: `p-${slug}`,
  authorName,
  rating,
  title,
  body,
  createdAt: new Date(SEED_NOW - daysAgo * 86_400_000).toISOString(),
  verifiedPurchase: verified,
}));

/* ---------------- Assemble products ---------------- */

export const products: Product[] = seeds.map((s) => {
  demoArt[s.slug] = s.art;
  const own = reviews.filter((r) => r.productId === `p-${s.slug}`);
  const ratingCount = own.length;
  const ratingAverage = ratingCount ? own.reduce((sum, r) => sum + r.rating, 0) / ratingCount : 0;
  return {
    id: `p-${s.slug}`,
    slug: s.slug,
    name: s.name,
    brand: brand(s.brand),
    category: category(s.category),
    gender: s.gender,
    tagline: s.tagline,
    description: s.description,
    notes: s.notes,
    images: [
      { url: `/demo/products/${s.slug}-1.svg`, alt: `${s.name} ${category(s.category).singular.toLowerCase()} bottle`, width: 800, height: 1000 },
      { url: `/demo/products/${s.slug}-2.svg`, alt: `${s.name} bottle detail`, width: 800, height: 1000 },
      { url: `/demo/products/${s.slug}-3.svg`, alt: `${s.name} fragrance notes`, width: 800, height: 1000 },
    ],
    variants: buildVariants(s.slug, s.variants),
    isFeatured: Boolean(s.featured),
    isBestSeller: Boolean(s.bestSeller),
    isNew: s.daysAgo <= 30,
    salesCount: s.salesCount,
    ratingAverage: Math.round(ratingAverage * 10) / 10,
    ratingCount,
    createdAt: new Date(SEED_NOW - s.daysAgo * 86_400_000).toISOString(),
    collectionSlugs: s.collections ?? [],
  };
});

/* ---------------- Collections ---------------- */

export const collections: Collection[] = [
  {
    id: "col-oils",
    slug: "perfume-oils",
    name: "Perfume Oils",
    description: categories[0].description,
    image: { url: "/demo/campaign/collection-perfume-oils.svg", alt: "Perfume oil bottles on a stone plinth", width: 800, height: 1000 },
  },
  {
    id: "col-mists",
    slug: "body-mists",
    name: "Body Mists",
    description: categories[1].description,
    image: { url: "/demo/campaign/collection-body-mists.svg", alt: "Frosted body mist bottles", width: 800, height: 1000 },
  },
  {
    id: "col-sprays",
    slug: "body-sprays",
    name: "Body Sprays",
    description: categories[2].description,
    image: { url: "/demo/campaign/collection-body-sprays.svg", alt: "Matte body spray cans", width: 800, height: 1000 },
  },
  {
    id: "col-best",
    slug: "best-sellers",
    name: "Best Sellers",
    description: "The fragrances our customers return to again and again.",
    image: { url: "/demo/campaign/collection-best-sellers.svg", alt: "A group of RESH best-selling fragrances", width: 800, height: 1000 },
  },
  {
    id: "col-oud",
    slug: "the-oud-edit",
    name: "The Oud Edit",
    description: "Smoky, resinous and opulent — our deepest oud compositions in one place.",
    image: { url: "/demo/campaign/collection-oud-edit.svg", alt: "Dark oud fragrances on charcoal", width: 800, height: 1000 },
  },
];

/**
 * Which products belong to a collection. In the database (Phase 3) this is
 * simply the product_collections join table; here category collections and
 * Best Sellers are derived, curated ones use collectionSlugs.
 */
export function productInCollection(product: Product, collectionSlug: string): boolean {
  if (collectionSlug === "best-sellers") return product.isBestSeller;
  if (categories.some((c) => c.slug === collectionSlug)) return product.category.slug === collectionSlug;
  return product.collectionSlugs.includes(collectionSlug);
}

/* ---------------- Testimonials & settings ---------------- */

export const testimonials: Testimonial[] = [
  {
    id: "t-1",
    authorName: "Hauwa I.",
    location: "Abuja",
    quote: "RESH helped me find a scent that finally feels like me. The oils last all day and the packaging is beautiful.",
    productName: "Velvet Rose",
  },
  {
    id: "t-2",
    authorName: "Segun A.",
    location: "Lagos",
    quote: "Ordered on WhatsApp in the morning, delivered in Lagos two days later. Oud Noir is now my everyday scent.",
    productName: "Oud Noir",
  },
  {
    id: "t-3",
    authorName: "Mariam D.",
    location: "Kano",
    quote: "I bought the mists as gifts and everyone asked where they were from. Thoughtful, elegant, and great value.",
    productName: "Vanilla Cashmere",
  },
];

export const storeSettings: StoreSettings = {
  storeName: "RESH",
  // Demo copy — editable by the admin from Phase 6.
  announcement: "Delivering across Nigeria from our Abuja studio · Order on WhatsApp anytime",
  whatsappNumber: "2348137123400",
  contactEmail: null,
  socials: [],
};
