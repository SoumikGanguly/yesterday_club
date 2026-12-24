import { create } from "zustand";
import { book, type Book } from "./document";
export type Edit = (draft: Book) => void;
type State = {
  document?: Book;
  past: Book[];
  future: Book[];
  load: (b: Book) => void;
  change: (edit: Edit) => void;
  undo: () => void;
  redo: () => void;
};
export const useEditor = create<State>((set) => ({
  past: [],
  future: [],
  load: (b) => set({ document: book.parse(b), past: [], future: [] }),
  change: (edit) =>
    set((s) => {
      if (!s.document) return s;
      const next = structuredClone(s.document);
      edit(next);
      delete next.revision;
      next.cover = next.front.items.find((e) => e.kind === "image")?.asset;
      return {
        document: next,
        past: [...s.past.slice(-59), s.document],
        future: [],
      };
    }),
  undo: () =>
    set((s) =>
      s.document && s.past.length
        ? {
            document: s.past.at(-1),
            future: [s.document, ...s.future],
            past: s.past.slice(0, -1),
          }
        : s,
    ),
  redo: () =>
    set((s) =>
      s.document && s.future.length
        ? {
            document: s.future[0],
            past: [...s.past, s.document],
            future: s.future.slice(1),
          }
        : s,
    ),
}));
