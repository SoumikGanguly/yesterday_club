export const rules = {
  Softcover: {
    base: [699, 999, 1199, 1199],
    step: 4,
    extra: 99,
    min: [24, 32, 32, 32],
    covers: { Printed: 0, "Soft touch": 149 },
    allowance: 0,
    gutter: 5,
    first: "right",
    structure: "single",
    inside: true,
    description: "Flexible printed wrap with a narrow glued edge.",
  },
  Hardcover: {
    base: [0, 1499, 1699, 1699],
    step: 4,
    extra: 119,
    min: [0, 32, 32, 32],
    covers: { Printed: 0, Linen: 349 },
    allowance: 4,
    gutter: 8,
    first: "right",
    structure: "wrap",
    inside: false,
    description: "Rigid boards, bound block and a printable case spine.",
  },
  Layflat: {
    base: [0, 1799, 2199, 2199],
    step: 2,
    extra: 149,
    min: [0, 20, 20, 20],
    covers: { Printed: 0, Linen: 399 },
    allowance: 3,
    gutter: 2,
    first: "left",
    structure: "spread",
    inside: false,
    description: "Mounted leaves that open across the centre fold.",
  },
} as const;
export type Binding = keyof typeof rules;
export const sizes = [
  ["6 × 6 in", 152.4, 152.4, 0.75],
  ["8 × 8 in", 203.2, 203.2, 1],
  ["A4 portrait", 210, 297, 1.25],
  ["A4 landscape", 297, 210, 1.25],
] as const;
export const papers = {
  Standard: [0, 0.13],
  "Premium matte": [249, 0.17],
  "Premium glossy": [199, 0.15],
  "Silk or lustre": [299, 0.19],
} as const;
export const spec = {
  max: 120,
  bleed: 3,
  safe: 5,
  target: 300,
  warn: 200,
  severe: 150,
  maxPdf: 100 * 1024 ** 2,
  maxSheets: 124,
  maxPhoto: 40 * 1024 ** 2,
  spineMinimum: 5,
  mount: 0.45,
  basePaperPages: 32,
  shipping: 9900,
  freeAt: 99900,
  discounts: [
    [10, 15],
    [5, 10],
    [2, 5],
  ],
  passportPages: 36,
  stickersPerPage: 1,
};
export const bindings = Object.keys(rules) as Binding[];
export const products = bindings
  .flatMap((binding) =>
    sizes.flatMap(([name, widthMm, heightMm, factor], i) =>
      rules[binding].base[i]
        ? [
            {
              id: binding + "-" + i,
              binding,
              name,
              widthMm,
              heightMm,
              factor,
              pricePaise: rules[binding].base[i] * 100,
              min: rules[binding].min[i],
            },
          ]
        : [],
    ),
  )
  .sort(
    (a, b) => Number(b.pricePaise === 149900) - Number(a.pricePaise === 149900),
  );
export type Format = (typeof products)[number];
export const colours = [
  "#103e2b",
  "#c94329",
  "#e9b83d",
  "#267b7b",
  "#f7efdf",
  "#1c2021",
  "#f1b7a9",
];
export const money = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN");
export function validCount(f: Format, n: number) {
  return (
    n >= f.min && n <= spec.max && (n - f.min) % rules[f.binding].step === 0
  );
}
export function roundCount(f: Format, n: number) {
  const step = rules[f.binding].step;
  return Math.max(f.min, Math.ceil(n / step) * step);
}
export function cost(
  f: Format,
  n: number,
  paper: keyof typeof papers,
  material: string,
) {
  const r = rules[f.binding],
    cover = (r.covers as Record<string, number>)[material];
  if (!validCount(f, n) || !Object.hasOwn(r.covers, material))
    throw Error("Incompatible specification");
  return (
    f.pricePaise +
    100 *
      (cover +
        Math.round(((papers[paper][0] * n) / spec.basePaperPages) * f.factor) +
        ((n - f.min) / r.step) * r.extra)
  );
}
export const shipping = (net: number) =>
  net > 0 && net < spec.freeAt ? spec.shipping : 0;
export const linePrice = (price: number, q: number) =>
  Math.round(
    (price * q * (100 - (spec.discounts.find(([min]) => q >= min)?.[1] ?? 0))) /
      100,
  );
