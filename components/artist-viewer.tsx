"use client";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import { Pic } from "./paper";
export const pairDescriptions = [
  "Clouds over a valley and a figure resting in the grass",
  "Roses in the sun and three figures walking through a park",
  "Flower garlands against a pink wall and a tree branching into the light",
  "A face crossed by sunlight and a figure in a shadowed doorway",
  "A street scene and a view through an opening in rock",
  "A gathering outdoors and a mountain ridge beneath clouds",
  "A group gathered around a table and a shrine, in black and white",
  "An animal in a clearing and a figure lying under trees",
  "A procession and a rooster perched on a fence",
];
export function ArtistViewer({
  frames,
  start = 0,
  series = false,
}: {
  frames: { image: string; text: string }[];
  start?: number;
  series?: boolean;
}) {
  const [index, set] = useState(start),
    modal = useRef<HTMLDialogElement>(null),
    touch = useRef<number | null>(null);
  const count = frames.length,
    frame = frames[index] ?? frames[0];
  function step(by: number) {
    set((i) => (i + count + by) % count);
  }
  const gestures = {
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
    },
    onTouchStart: (e: React.TouchEvent) => {
      touch.current = e.touches.length === 1 ? e.touches[0].clientX : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current === null) return;
      const delta = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1);
      touch.current = null;
    },
  };
  const controls = (
    <div className="proof-controls">
      {count > 1 && (
        <button aria-label="Previous photograph" onClick={() => step(-1)}>
          <ArrowLeft size={19} />
        </button>
      )}
      <small aria-live="polite">
        {count > 1
          ? String(index + 1).padStart(2, "0") +
            " / " +
            String(count).padStart(2, "0")
          : "Cover image"}
      </small>
      {count > 1 && (
        <button aria-label="Next photograph" onClick={() => step(1)}>
          <ArrowRight size={19} />
        </button>
      )}
    </div>
  );
  const alt = series
    ? pairDescriptions[index]
    : frame.text || "Photograph " + (index + 1);
  return (
    <div
      className="proof-viewer"
      role="group"
      aria-label="Photograph viewer"
      {...gestures}
    >
      <button
        className="proof-frame"
        aria-label="Enlarge photograph"
        onClick={() => modal.current?.showModal()}
      >
        <Pic src={frame.image} alt={alt} hero />
        <span>
          <Maximize2 size={17} />
        </span>
      </button>
      <div className="proof-bar">
        {controls}
        <small>{frame.text}</small>
      </div>
      {count > 1 && (
        <div className="negatives">
          {frames.map((f, i) => (
            <button
              key={i}
              aria-label={"View photograph " + (i + 1)}
              aria-pressed={index === i}
              onClick={() => set(i)}
            >
              <Pic src={f.image} />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={modal}
        aria-label="Enlarged photograph"
        className="proof-modal"
      >
        <button
          aria-label="Close viewer"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        <Pic src={frame.image} alt={alt} hero />
        <div className="proof-bar">
          {controls}
          <small>{frame.text}</small>
        </div>
      </dialog>
    </div>
  );
}
