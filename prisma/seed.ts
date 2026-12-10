import { Category, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PRODUCTS = [
  {
    name: "Apex 600D Kevlar Aramid MagSafe Case",
    slug: "apex-600d-kevlar-aramid-magsafe-case",
    description:
      "Woven from genuine aerospace-grade 600D aramid fiber, the Apex Case delivers razor-thin 0.95mm armor without adding pocket bulk. Engineered with an embedded N52H neodymium MagSafe ring and a CNC-machined anodized aluminum camera bezel, it locks onto magnetic mounts with zero slip while preserving the exact silhouette of your iPhone.",
    highlights: [
      "Genuine 600D aerospace aramid fiber weave with matte tactile grip",
      "Ultra-slim 0.95mm profile weighing just 21g",
      "High-flux N52H MagSafe magnet array (1,400g pull force)",
      "CNC-milled anodized aluminum camera lip and metallic buttons",
      "3D micro-chamfered edges for effortless swipe gestures",
    ],
    price: 69.0,
    compareAtPrice: 79.0,
    category: Category.CASES,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
    ],
    images: [
      "https://images.unsplash.com/photo-1615790166084-59ace2ae5ba2?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1773414422103-7aa2623de1fa?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 42,
    featured: true,
  },
  {
    name: "AeroClear Anti-Yellowing MagSafe Case",
    slug: "aeroclear-anti-yellowing-magsafe-case",
    description:
      "Showcase your iPhone's natural titanium finish without the amber haze that ruins ordinary clear cases. AeroClear pairs an optical-grade polycarbonate rear shell with German Bayer UV-stabilized TPU bumpers and corner air-cushion dispersion, absorbing 3.0m drops while staying crystal clear.",
    highlights: [
      "UV-resistant Bayer polymer engineered against yellowing",
      "3.0m (10ft) drop-rated air-pocket corner suspension",
      "Flush-mounted 38-piece N52 MagSafe magnetic ring",
      "2.0mm raised screen lip & 1.5mm camera lens perimeter",
      "Scratch-resistant 4H hard-coat optical backplate",
    ],
    price: 39.0,
    compareAtPrice: 49.0,
    category: Category.CASES,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1620073119058-711a3240980f?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 68,
    featured: true,
  },
  {
    name: "Nomadix Full-Grain Horween Leather MagSafe Case",
    slug: "nomadix-horween-leather-magsafe-case",
    description:
      "Wrapped in vegetable-tanned full-grain Horween leather over a rigid polycarbonate frame, Nomadix ages uniquely with every mile—developing a deep, burnished patina over time. Inside, Japanese microfiber cradles the glass back while internal shock ribs guard against concrete drops.",
    highlights: [
      "Sustainably sourced vegetable-tanned full-grain leather",
      "Develops a rich, bespoke patina within 60 days of daily carry",
      "Internal TPE shock-absorption bumper (2.4m drop tested)",
      "Precision-cut anodized aluminum volume & action buttons",
      "Integrated MagSafe array compatible with all Qi2 chargers",
    ],
    price: 59.0,
    compareAtPrice: 69.0,
    category: Category.CASES,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1688296526738-0b264f73592d?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1753802865414-72410ada0d29?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 31,
    featured: false,
  },
  {
    name: "Titan Armor Rugged Bumper Case",
    slug: "titan-armor-rugged-bumper-case",
    description:
      "Built for alpine trails, job sites, and uncompromising daily protection. Titan Armor fuses a honeycomb impact core with micro-knurled perimeter grip rails and a recessed MagSafe ring that locks tightly even through rough vibration.",
    highlights: [
      "Exceeds MIL-STD-810G with 4.2m (14ft) concrete drop rating",
      "Micro-knurled elastomer side rails for wet or gloved grip",
      "Dual lanyard anchor points integrated into bottom corner",
      "Dust-sealed tactile button caps and chamfered USB-C cutout",
      "Recessed N52 MagSafe ring stays flush and snag-free",
    ],
    price: 49.0,
    compareAtPrice: null,
    category: Category.CASES,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
    ],
    images: [
      "https://images.unsplash.com/photo-1603899122332-81418ddc0e12?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1615790166084-59ace2ae5ba2?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 54,
    featured: false,
  },
  {
    name: "Sapphire Privacy Tempered Glass 2-Pack",
    slug: "sapphire-privacy-tempered-glass-2-pack",
    description:
      "Keep sensitive messages, banking apps, and work threads strictly yours in crowded cabins and cafes. Our 28-degree micro-louver optical filter blacks out side-angle viewing while preserving crisp, true-tone Super Retina clarity head-on—installed flawlessly in 15 seconds with the included dust-pull tray.",
    highlights: [
      "28° narrow-angle micro-louver privacy protection",
      "Sapphire-infused 9H+ aluminosilicate glass resists keys & grit",
      "Auto-align dust-elimination applicator tray included (2-pack)",
      "Vacuum electroplated oleophobic layer repels smudges",
      "Case-friendly 2.5D curved edge fits all i-accessories bumpers",
    ],
    price: 34.0,
    compareAtPrice: 44.0,
    category: Category.SCREEN_PROTECTORS,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1689871176637-3421f13f4e6c?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1605000977407-2771f2f8e908?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 95,
    featured: true,
  },
  {
    name: "EdgeArmor 9H Anti-Reflective Glass 2-Pack",
    slug: "edgearmor-9h-anti-reflective-glass-2-pack",
    description:
      "Engineered for photographers and outdoor creators who refuse glare. EdgeArmor uses a multi-layer AR optical coating to cut surface reflections to under 1.2%, boosting sunlight legibility while guarding your OLED panel from edge-to-edge shatter.",
    highlights: [
      "Multi-layer anti-reflective coating (<1.2% reflectance)",
      "99.2% optical light transmittance preserves ProMotion HDR",
      "Double-ion-exchanged tempered glass rated to 9H hardness",
      "Precision speaker-mesh dust guard prevents lint buildup",
      "Includes 2 glass shields, alignment frame, and microfiber kit",
    ],
    price: 29.0,
    compareAtPrice: null,
    category: Category.SCREEN_PROTECTORS,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
    ],
    images: [
      "https://images.unsplash.com/photo-1620073119058-711a3240980f?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1689871176637-3421f13f4e6c?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 80,
    featured: false,
  },
  {
    name: "VoltGaN 35W Dual USB-C Fast Charger",
    slug: "voltgan-35w-dual-usb-c-fast-charger",
    description:
      "Ditch bulky OEM bricks for pocket-sized Gallium Nitride efficiency. VoltGaN 35W pumps your iPhone from 0 to 50% in just 24 minutes via USB-C PD 3.0 PPS, or splits dynamic wattage across your iPhone and Apple Watch simultaneously without overheating.",
    highlights: [
      "GaN III architecture runs 18°C cooler than silicon chargers",
      "Dual USB-C PD 3.0 PPS ports (35W single / 20W + 15W split)",
      "Charges iPhone 17 Pro from 0% to 50% in 24 minutes",
      "Foldable flat prongs vanish effortlessly into slim tech pouches",
      "ActiveShield thermal sensor samples temperature 40x/sec",
    ],
    price: 38.0,
    compareAtPrice: 45.0,
    category: Category.CHARGERS,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1591290619618-904f6dd935e3?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1760708825913-65a50b3dc39b?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 74,
    featured: true,
  },
  {
    name: "ApexGaN 65W 3-Port Travel Power Hub",
    slug: "apexgan-65w-3-port-travel-power-hub",
    description:
      "One compact block for your entire Apple ecosystem. Featuring two high-output USB-C PD ports and a legacy USB-A port, ApexGaN 65W powers a MacBook Air and fast-charges your iPhone at full speed—complete with slide-on EU and UK travel plugs.",
    highlights: [
      "65W total output: 2× USB-C PD 3.0 + 1× USB-A QC 3.0",
      "Intelligent load balancing (45W + 20W) for laptop + iPhone",
      "48% smaller footprint than standard 65W power bricks",
      "Includes snap-on US, EU, and UK international plug heads",
      "Matte fire-retardant polycarbonate shell with soft LED ring",
    ],
    price: 58.0,
    compareAtPrice: 68.0,
    category: Category.CHARGERS,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1760708825913-65a50b3dc39b?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1778854097091-2d983a903b04?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 39,
    featured: false,
  },
  {
    name: "KevlarCore 240W Braided USB-C Cable (2m)",
    slug: "kevlarcore-240w-braided-usb-c-cable-2m",
    description:
      "The last charging cable you will ever buy. Reinforced internally with Dupont Kevlar strands and sheathed in double-braided ballistic nylon, KevlarCore withstands over 35,000 sharp bends while supporting up to 240W USB PD 3.1 Extended Power Range.",
    highlights: [
      "USB-IF certified E-Marker chip rated up to 240W (48V/5A)",
      "Aramid-fiber internal core tested to 35,000+ bend cycles",
      "CNC zinc-alloy connector housings with laser-etched strain relief",
      "Generous 2-meter (6.6ft) reach with included leather cord strap",
      "Universal USB-C to USB-C fast charge & CarPlay data transfer",
    ],
    price: 24.0,
    compareAtPrice: 29.0,
    category: Category.CABLES,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
    ],
    images: [
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1591290619618-904f6dd935e3?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 112,
    featured: false,
  },
  {
    name: "GlideFlex 90° Right-Angle USB-C Cable (1.5m)",
    slug: "glideflex-90-right-angle-usb-c-cable",
    description:
      "Designed for unobstructed horizontal gaming, CarPlay consoles, and tight bedside outlets. GlideFlex routes the cable cleanly along your iPhone's frame via a low-profile 90-degree L-connector wrapped in tangle-free liquid silicone.",
    highlights: [
      "Low-profile 90° right-angle connector clears hands & mounts",
      "Ultra-supple liquid silicone jacket never kinks or tangles",
      "Supports 60W USB-C Power Delivery & 480Mbps CarPlay sync",
      "25,000-bend tested TPE neck with anodized alloy shell",
      "1.5m (5ft) ideal length for desk, bedside, or vehicle console",
    ],
    price: 22.0,
    compareAtPrice: null,
    category: Category.CABLES,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
    ],
    images: [
      "https://images.unsplash.com/photo-1778854097091-2d983a903b04?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 64,
    featured: false,
  },
  {
    name: "Orbit Qi2 15W Magnetic Charging Stand",
    slug: "orbit-qi2-15w-magnetic-charging-stand",
    description:
      "Machined from solid aerospace aluminum with a 420g weighted anti-slip base, Orbit anchors firmly to your nightstand or studio desk for effortless one-handed snap-off. Official Qi2 certification delivers full 15W wireless fast charging while positioning your iPhone cleanly for iOS StandBy Mode.",
    highlights: [
      "Official Qi2 certified 15W fast magnetic wireless charging",
      "Secondary 5W Qi pad on base for AirPods or second device",
      "420g weighted CNC aluminum base enables one-handed removal",
      "45° precision friction hinge for portrait & StandBy landscape",
      "Includes 30W GaN adapter and 1.5m braided USB-C cable",
    ],
    price: 89.0,
    compareAtPrice: 109.0,
    category: Category.MAGSAFE,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1758218134520-6a346d607ae0?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1605000977407-2771f2f8e908?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 27,
    featured: true,
  },
  {
    name: "Vault Magnetic Leather Wallet Stand",
    slug: "vault-magnetic-leather-wallet-stand",
    description:
      "Consolidate your everyday carry into one razor-thin magnetic silhouette. Vault securely holds up to 3 embossed cards behind an RFID-shielded lining, snaps to your iPhone with 1,600g of neodymium force, and unfolds on a damped stainless hinge into an instant viewing stand.",
    highlights: [
      "Holds 1–3 cards securely with internal spring tension clip",
      "1,600g ultra-strong N52 MagSafe array prevents pocket slip",
      "Integrated stainless steel hinge adjusts from 15° to 160°",
      "Full-grain oil-tanned leather with RFID-blocking shield",
      "Thumb-glide bottom cutout for instant single-handed card access",
    ],
    price: 44.0,
    compareAtPrice: 54.0,
    category: Category.MAGSAFE,
    compatibleModels: [
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 14",
    ],
    images: [
      "https://images.unsplash.com/photo-1753802865414-72410ada0d29?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1688296526738-0b264f73592d?auto=format&fit=crop&w=1200&q=85",
    ],
    stock: 46,
    featured: true,
  },
];

async function main() {
  console.log("Seeding i-accessories catalog...");

  for (const item of PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        highlights: item.highlights,
        price: item.price,
        compareAtPrice: item.compareAtPrice,
        category: item.category,
        compatibleModels: item.compatibleModels,
        images: item.images,
        stock: item.stock,
        featured: item.featured,
      },
      create: item,
    });
  }

  const count = await prisma.product.count();
  console.log(`Seed complete. Total products in catalog: ${count}`);
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
