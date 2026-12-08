/**
 * Seed base content: categories, a few factual FAQs, and draft legal pages.
 *   npm run seed            -> categories, FAQs, draft pages (safe for production)
 *   npm run seed -- --demo  -> ALSO adds demo products flagged isDemo (hidden in production)
 * Existing records are never overwritten.
 */
import { connect } from "./_db";
import { Category } from "../src/models/Category";
import { Product } from "../src/models/Product";
import { FAQ, Gallery, Page } from "../src/models/Content";
import { DEFAULT_CATEGORIES, MANAGED_PAGES } from "../src/lib/defaults";

const FAQS = [
  {
    question: "Where do your automotive parts come from?",
    answer: "Our inventory is sourced from returned and undelivered shipments. Each listing shows the condition information we have for that item.",
  },
  {
    question: "How do I know if a part fits my vehicle?",
    answer: "Check the vehicle compatibility and manufacturer part number on the product page and compare them with your vehicle documentation. If compatibility isn't listed or you're unsure, contact us before ordering.",
  },
  {
    question: "How can I ask about a specific part?",
    answer: "Send us the part name or manufacturer part number through the contact page, by email at info@bontel.ca or by phone at 647-873-0574.",
  },
];

const GALLERY: [string, string][] = [
  ["assorted-auto-parts-display", "Assorted automotive parts"],
  ["automotive-components-flat-lay", "Automotive components"],
  ["car-parts-and-packages", "Car parts and packages"],
  ["parts-shelving-concept", "Parts on shelving"],
  ["warehouse-engine-inventory-concept", "Engine inventory"],
  ["shipping-warehouse-concept", "Shipping area"],
  ["boxed-headlight-returns-concept", "Boxed headlight"],
  ["returned-parts-box-concept", "Returned parts box"],
  ["warehouse-worker-scanning-concept", "Scanning inventory"],
  ["vehicles-indoor-display-concept", "Vehicles indoors"],
  ["engine-bay-detail", "Engine bay detail"],
];

const DEMO = [
  { name: "Drilled & Slotted Front Brake Rotor", brand: "Demo Brand", cat: "brake-system", price: 8999, cond: "open-box", mpn: "DEMO-BR-100", img: "/images/demo-products/brake-kit.webp", fit: [{ yearFrom: 2015, yearTo: 2020, make: "Honda", model: "Civic" }] },
  { name: "Ceramic Brake Pad Set (Front)", brand: "Demo Brand", cat: "brake-system", price: 4599, cond: "new", mpn: "DEMO-BP-200", img: "/images/demo-products/brake-kit.webp", fit: [{ yearFrom: 2014, yearTo: 2019, make: "Toyota", model: "Corolla" }] },
  { name: "Remanufactured Alternator 150A", brand: "Demo Electric", cat: "electrical", price: 18900, cond: "refurbished", mpn: "DEMO-ALT-150", img: "/images/demo-products/alternator.webp", fit: [{ yearFrom: 2012, yearTo: 2017, make: "Ford", model: "F-150" }] },
  { name: "Performance Air Filter Panel", brand: "Demo Flow", cat: "filters", price: 3499, cond: "like-new", mpn: "DEMO-AF-300", img: "/images/demo-products/air-filter.webp", fit: [] },
  { name: "Coilover Suspension Kit", brand: "Demo Ride", cat: "suspension", price: 64900, cond: "open-box", mpn: "DEMO-CO-400", img: "/images/demo-products/red-coilover.webp", fit: [{ yearFrom: 2016, yearTo: 2021, make: "Subaru", model: "WRX" }] },
  { name: "Iridium Spark Plug (4-Pack)", brand: "Demo Spark", cat: "engine-parts", price: 3999, cond: "new", mpn: "DEMO-SP-500", fit: [] },
  { name: "LED Headlight Assembly (Driver Side)", brand: "Demo Lights", cat: "body-parts", price: 22900, cond: "used", mpn: "DEMO-HL-600", img: "/images/demo-products/led-headlight.webp", fit: [{ yearFrom: 2018, yearTo: 2022, make: "Hyundai", model: "Elantra" }] },
  { name: "All-Weather Floor Mat Set", brand: "Demo Interiors", cat: "accessories", price: 7999, cond: "new", mpn: "DEMO-FM-700", fit: [] },
];

async function main() {
  const demo = process.argv.includes("--demo");
  const mongoose = await connect();
  await Promise.all([Category.init(), Product.init(), FAQ.init(), Page.init()]);

  for (const [i, c] of DEFAULT_CATEGORIES.entries()) {
    await Category.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, order: i + 1, visible: true } }, { upsert: true });
  }
  // Swap the old vector placeholders for the supplied photos (admin-uploaded images are left alone).
  for (const c of DEFAULT_CATEGORIES) {
    await Category.updateOne({ slug: c.slug, image: `/images/categories/${c.slug}.svg` }, { $set: { image: c.image } });
  }
  console.log(`Categories ensured: ${DEFAULT_CATEGORIES.length}`);

  if ((await Gallery.countDocuments()) === 0) {
    await Gallery.insertMany(GALLERY.map(([file, title], i) => ({ image: `/images/gallery/${file}.webp`, title, alt: title, order: i + 1, visible: true })));
    console.log(`Gallery images added: ${GALLERY.length}`);
  }

  if ((await FAQ.countDocuments()) === 0) {
    await FAQ.insertMany(FAQS.map((f, i) => ({ ...f, order: i + 1, group: "General" })));
    console.log(`FAQs added: ${FAQS.length}`);
  }

  for (const p of MANAGED_PAGES.filter((x) => x.legal)) {
    await Page.updateOne(
      { slug: p.slug },
      { $setOnInsert: { slug: p.slug, title: p.title, status: "draft", body: "<p>Draft — replace with client-approved text before publishing.</p>" } },
      { upsert: true }
    );
  }
  console.log("Legal pages ensured as drafts.");

  if (demo) {
    const cats = new Map((await Category.find().lean()).map((c) => [c.slug, c._id]));
    for (const [i, d] of DEMO.entries()) {
      const sku = `DEMO-${String(i + 1).padStart(3, "0")}`;
      await Product.updateOne(
        { sku },
        {
          $setOnInsert: {
            name: d.name,
            slug: `demo-${d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "")}`,
            sku,
            mpn: d.mpn,
            brand: d.brand,
            category: cats.get(d.cat),
            shortDescription: "Demonstration listing for development and preview only. Not real inventory.",
            description: "This is a demo product used to preview the storefront layout. It is hidden on production deployments.",
            condition: d.cond,
            conditionNotes: "Demo item — no real condition data.",
            priceCents: d.price,
            stock: 3 + i,
            image: ("img" in d && d.img) || `/images/categories/${d.cat}.webp`,
            specifications: [{ label: "Demo", value: "Yes" }],
            compatibility: d.fit,
            featured: i < 4,
            status: "published",
            isDemo: true,
          },
        },
        { upsert: true }
      );
    }
    console.log(`Demo products ensured: ${DEMO.length} (isDemo=true, hidden in production)`);
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
