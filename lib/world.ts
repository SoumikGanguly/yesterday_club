import { z } from "zod";
import type { Photo } from "./document";
export const reserved =
  "admin api club account shop photobooks studio discover publish cart checkout order orders login signup settings about contact help search contribute privacy terms assets static yesterdayclub yesterday-club yesterday support staff copyright shipping returns trade".split(
    " ",
  );
export const handle = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .min(3)
  .max(30)
  .refine((x) => !reserved.includes(x), "Reserved username");
export type Profile = {
  id: string;
  username: string;
  name: string;
  bio: string;
  city: string;
  discipline: string;
  hero: string;
  avatar?: string;
  logo?: string;
  theme: string;
  accent: string;
  sections: string[];
  featured: string;
  tagline: string;
  contact?: boolean;
  stats?: boolean;
  social?: string;
  type?: string;
  columns?: number;
  position?: string;
  creator: boolean;
  revision?: string;
  sample?: boolean;
};
export function profile(id: string, name = ""): Profile {
  return {
    id,
    name,
    username: "",
    bio: "",
    city: "",
    discipline: "",
    hero: "/road.jpg",
    theme: "Editorial",
    accent: "#c94329",
    sections: [
      "Books",
      "Prints",
      "Gallery",
      "Stories",
      "Travels",
      "Bookshelf",
      "About",
    ],
    featured: "",
    tagline: "",
    creator: false,
  };
}
export type Block = {
  id: string;
  kind: string;
  text: string;
  image?: string;
  hidden?: boolean;
  assetKey?: string;
};
export type Entry = {
  id: string;
  owner: string;
  kind: "travels" | "stories" | "gallery";
  title: string;
  subtitle: string;
  places: string;
  date: string;
  end: string;
  trip: string;
  book: string;
  blocks: Block[];
  image: string;
  slug: string;
  published?: string;
  details?: string;
};
export type Variant = { name: string; cost: number; price: number };
export type Work = {
  id: string;
  owner: string;
  slug: string;
  kind: "books" | "prints" | "shop";
  title: string;
  image: string;
  description: string;
  category: string;
  variants: Variant[];
  previews: string[];
  revision: string;
  date: string;
  limit: number;
  gallery?: string;
  proof: string;
  credit?: string;
  edition?: string;
};
export type Line = {
  id: string;
  work: string;
  revision: string;
  creator: string;
  kind: Work["kind"];
  variant: string;
  qty: number;
  price: number;
  title: string;
  image: string;
  url: string;
  previews: string[];
  numbers?: number[];
};
export type Ledger = {
  fulfilment?: string;
  id: string;
  creator: string;
  order: string;
  date: string;
  region: string;
  collector: string;
  line: Line;
  gross: number;
  commission: number;
  fees: number;
  production: number;
  net: number;
  status: string;
  adjustment: number;
};
export type Archive = {
  version: 1;
  id: string;
  creator: boolean;
  draft: Profile;
  aliases: string[];
  saved: string[];
  entries: (Entry & { photos: Photo[] })[];
  shelf: string[];
  labels: Record<string, string>;
  featured: string;
  placements: Record<
    string,
    {
      page: number;
      x: number;
      y: number;
      rotation: number;
      note: string;
      image?: string;
    }
  >;
};
export type Ticket = {
  id: string;
  type: string;
  subject: string;
  message: string;
  status: string;
  notes: string;
};
export const campaign = {
  title: "Yesterday was a good day.",
  copy: "Make photobooks from the trips, the people and the perfectly ordinary days you want to remember.",
  desktop: "/family-drive.png",
  mobile: "/family-drive.png",
  video: "",
  primary: "Make a book",
  secondary: "Explore the Club",
  first: "/photobooks",
  second: "/club",
  position: "left",
  theme: "light",
  sections: "Things,Make,Discover,Artists,Club,Passport,Publish,Care,Letter",
  featured: "",
  artists: "",
  collection: "Field notes",
  newsletter: "Good things take time. So do our emails.",
  announcement: "",
  footer: "Trade partnerships|/trade",
  commission: 12,
  sticker: "Yesterday Club",
  mark: "/icon.svg",
};
export type Records = {
  archive: Archive;
  profile: Profile;
  entry: Entry;
  work: Work;
  source: { owner: string; photo?: Photo; revision?: string };
  ledger: Ledger;
  ticket: Ticket;
  config: typeof campaign;
  publicShelf: {
    id: string;
    owner: string;
    title: string;
    image: string;
    url: string;
  };
  stock: number;
  alias: string;
  claim: string;
  workVersion: Work;
};
export const prints = [
  ["Postcard · 6 × 4 in · matte", 4900, 6],
  ["Photographic · 10 × 8 in · lustre", 19900, 10],
  ["Fine art · A3 · matte", 49900, 16.54],
] as const;
export function compatible(
  photo: Pick<Photo, "width" | "height">,
  inches: number,
) {
  return Math.max(photo.width, photo.height) >= inches * 200;
}
export function earnings(price: number, cost: number, rate: number) {
  const fees = Math.round(price * 0.02),
    commission = Math.round((price * rate) / 100),
    production = cost + 3500;
  return {
    gross: price,
    fees,
    commission,
    production,
    net: price - fees - commission - production,
  };
}
const stock = [
  {
    sku: 0,
    category: "Prints and postcards",
    title: "Coast postcard set",
    image: "/sea.jpg",
    name: "Four cards",
    price: 299,
    description:
      "Four small departures for the postbox. Send a little of the coast to a friend, or keep the set together on a wall.",
  },
  {
    sku: 2,
    category: "Travel accessories",
    title: "Route card",
    image: "/route.svg",
    name: "Fold-out",
    price: 199,
    description:
      "A folding illustrated route to tuck between the pages of a travel journal.",
  },
  {
    sku: 3,
    category: "Collectibles",
    title: "Sunrise sticker",
    image: "/icon.svg",
    name: "One sticker",
    price: 99,
    description:
      "The Yesterday Club sunrise for a camera case, suitcase or letter.",
  },
];
export const categories = [
  "Photobooks",
  "Zines",
  ...stock.map((item) => item.category),
];
export const discoverLinks = [
  ["By artists", "/discover/artists"],
  ["By works", "/discover/works"],
  ["By collections", "/discover/collections"],
];
export const isZine = (w: Work) =>
  w.kind === "books" && /^zine\b/i.test(w.category);
export const slug = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const artists: Profile[] = [
  [
    "stawb",
    "Stawb Bose Sarkar",
    "Photography",
    "",
    "/change-3.jpg",
    "Change · A collaboration with Francesco Mariani",
  ],
  [
    "neel-verma",
    "Neel Verma",
    "Travel photography",
    "Gangtok",
    "/peak.jpg",
    "Journeys along the high passes.",
  ],
  [
    "tara-sen",
    "Tara Sen",
    "Documentary photography",
    "Delhi",
    "/city.jpg",
    "Small rituals in crowded streets.",
  ],
  [
    "jo-paper",
    "Jo Paper",
    "Illustration",
    "Panaji",
    "/route.svg",
    "Drawn itineraries and imaginary roads.",
  ],
  [
    "ari-roy",
    "Ari Roy",
    "Fine art photography",
    "Mumbai",
    "/sea.jpg",
    "Studies in water and light.",
  ],
  [
    "mira-ray",
    "Mira Ray",
    "Visual storytelling",
    "Pune",
    "/us.jpg",
    "The quieter side of growing up.",
  ],
].map(([username, name, discipline, city, hero, tagline], i) => ({
  ...profile("yc-" + i, name),
  username,
  discipline,
  city,
  hero,
  tagline,
  theme: ["Darkroom", "Editorial", "Gallery"][i % 3],
  creator: true,
  sample: true,
  sections: i
    ? ["Books", "Prints", "Gallery", "Stories", "Travels", "About"]
    : ["Gallery", "About"],
}));
export const change =
  "https://www.fstopmagazine.com/pastissues/121/mariani-sarkar.html";
export const samples: Entry[] = artists.map((a, i) => ({
  id: "collection-" + i,
  owner: a.id,
  kind: "gallery",
  slug: i ? "fieldwork" : "change",
  title: i ? "Fieldwork" : "Change",
  subtitle: i
    ? a.tagline
    : "Francesco Mariani & Stawb Bose Sarkar · F-Stop Magazine, issue 121",
  image: a.hero,
  date: "",
  end: "",
  places: "",
  trip: "",
  book: "",
  blocks: (i
    ? [a.hero]
    : Array.from({ length: 9 }, (_, j) => "/change-" + (j + 1) + ".jpg")
  ).map((image, j) => ({
    id: String(j),
    image,
    kind: "Photo",
    text: i
      ? a.name
      : "Change / " + (j + 1) + " · Francesco Mariani & Stawb Bose Sarkar",
  })),
}));
samples.push(
  {
    ...samples[1],
    kind: "travels",
    slug: "along-the-pass",
    id: "journey-1",
    title: "Along the pass",
    places: "Sikkim",
    date: "2025-10-03",
    end: "2025-10-07",
    subtitle: "An October notebook from the hills.",
    blocks: [
      {
        id: "journal-1",
        kind: "Paragraph",
        text: "We left before sunrise with our woollens in a paper bag. By the second bend, we had put everything on.",
      },
    ],
  },
  {
    ...samples[2],
    kind: "stories",
    slug: "after-hours",
    id: "essay-2",
    title: "After hours",
    places: "",
    date: "2025-08-17",
    subtitle: "Watching a street change colour at dusk.",
    blocks: [
      {
        id: "journal-2",
        kind: "Quote",
        text: "The lanterns came on one at a time.",
      },
      {
        id: "journal-3",
        kind: "Paragraph",
        text: "I had one frame left. I waited for the last shopkeeper to turn the key.",
      },
    ],
  },
);
export const works: Work[] = artists.slice(1).flatMap((a, i) =>
  (["books", "prints"] as const).map((kind, j) => {
    const title = [
      ["Passes", "Snow line"],
      ["The night market", "Last lantern"],
      ["By hand", "The long way"],
      ["Tidal hours", "Still blue"],
      ["After school", "Sunday"],
    ][i][j];
    return {
      id: "work-" + i + j,
      owner: a.id,
      slug: slug(title),
      kind,
      title,
      image: a.hero,
      description: a.tagline,
      category: !j && i === 2 ? "Zine · Illustration" : a.discipline,
      variants: [
        j
          ? { name: "8 × 10 in · matte", price: 69000, cost: 19900 }
          : {
              name: "Softcover · 6 × 6 in · 24 pages · English",
              price: 119900,
              cost: 69900,
            },
      ],
      previews: j ? [] : ["/road.jpg", "/sea.jpg"],
      revision: "proof-" + i + j,
      date: "2026-0" + (i + 1) + "-01",
      limit: i === 3 ? 25 : 0,
      proof: "Published",
      gallery: "collection-" + (i + 1),
    };
  }),
);
export const goods: Work[] = stock.map(
  ({ sku, category, title, image, description, name, price }) => ({
    id: "stock-" + sku,
    owner: "",
    kind: "shop",
    title,
    slug: slug(title),
    category,
    image,
    description,
    variants: [{ name, price: price * 100, cost: 0 }],
    previews: [],
    revision: "sku-" + sku,
    date: "",
    limit: 0,
    proof: "Published",
  }),
);
export function url(w: Work, profiles: Profile[]) {
  return (
    "/" +
    (w.kind === "shop"
      ? "shop/" + slug(w.category)
      : profiles.find((p) => p.id === w.owner)?.username + "/" + w.kind) +
    "/" +
    w.slug
  );
}
export function makeLine(
  w: Work,
  v: Variant,
  qty: number,
  people: Profile[],
): Line {
  return {
    id: w.id + "-" + w.variants.indexOf(v),
    work: w.id,
    revision: w.revision,
    creator: w.owner,
    kind: w.kind,
    variant: v.name,
    qty,
    price: v.price,
    title: w.title,
    image: w.image,
    url: url(w, people),
    previews: w.previews,
  };
}
export function allocate(w: Work, sold: number, q: number) {
  if (
    !Number.isSafeInteger(q) ||
    q < 1 ||
    q > 999 ||
    (w.limit && sold + q > w.limit)
  )
    throw Error("Check quantity and edition availability.");
  return w.limit ? Array.from({ length: q }, (_, i) => sold + i + 1) : [];
}
