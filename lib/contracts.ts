import type { Book, Asset, products, templates } from "./document";
export type Order = {
  id: string;
  books: Book[];
  totalPaise: number;
  status: "local-draft";
};
export interface Services {
  analytics: { track: (event: import("./campaign").CampaignEvent) => void };
  assisted: { save: (brief: string) => void; read: () => string };
  products: typeof products;
  templates: typeof templates;
  price: (book: Book) => number;
  auth: { current: () => { name: string; mode: "guest" } };
  location: { country: () => string };
  projects: {
    list: () => Promise<Book[]>;
    save: (b: Book) => Promise<void>;
    get: (id: string) => Promise<Book | undefined>;
  };
  assets: {
    save: (original: Blob, display: Blob) => Promise<Asset>;
    read: (a: Asset, size: "original" | "display") => Promise<Blob>;
  };
  collaboration: {
    submit: (token: string, asset: Asset) => Promise<void>;
    list: (token: string) => Promise<Asset[]>;
  };
  bookshelf: { list: () => Promise<Book[]> };
  passport: { stamps: () => Promise<number[]> };
  cart: {
    bag: () => Promise<(Book | import("./world").Line)[]>;
    addLine: (line: import("./world").Line) => Promise<void>;
    list: () => Promise<Book[]>;
    add: (b: Book) => Promise<void>;
    remove: (id: string) => Promise<void>;
  };
  orders: {
    draft: () => Promise<Order>;
    get: (id: string) => Promise<Order | undefined>;
  };
  admin: { seed: () => Promise<void>; reset: () => Promise<void> };
  pdf: {
    inspect: (
      file: File,
      canvas: HTMLCanvasElement,
    ) => Promise<{ pages: number; widthMm: number; heightMm: number }>;
    proof: (book: Book) => Promise<Uint8Array>;
  };
}
