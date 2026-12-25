"use client";
import {
  Stage,
  Layer,
  Group,
  Rect,
  Text,
  Image as Picture,
  Transformer,
  Line,
} from "react-konva";
import { useState, useEffect, useRef } from "react";
import type Konva from "konva";
import { spec, rules } from "@/lib/catalogue";
import { geometry, surfaces, visibleItems } from "@/lib/engine";
import { lines, key, printable, type Item, type Book } from "@/lib/document";
import { usePhotoUrl } from "./render";
export type Guides = {
  trim: boolean;
  bleed: boolean;
  safe: boolean;
  gutter: boolean;
  spine: boolean;
};
export type CanvasProps = {
  b: Book;
  side: string;
  index: number;
  pair: boolean;
  zoom: number;
  guides: Guides;
  selected: string;
  select: (page: string, id: string) => void;
  update: (id: string, props: Partial<Item>) => void;
  drop: (id: string, photo: string) => void;
};
function Artwork({ e, b }: { e: Item; b: Book }) {
  const url = usePhotoUrl(e.asset),
    [img, set] = useState<HTMLImageElement>();
  useEffect(() => {
    if (!url) return;
    const pic = new Image();
    pic.onload = () => set(pic);
    pic.src = url;
    return () => {
      pic.onload = null;
    };
  }, [url]);
  if (e.kind === "text")
    return (
      <Text
        text={lines(e).join("\n")}
        fontFamily={e.font}
        fontStyle={e.bold ? "bold" : "normal"}
        align={e.align}
        lineHeight={e.line}
        fontSize={e.size}
        width={e.w}
        height={e.h + 0.01}
        wrap="none"
        fill={e.color}
      />
    );
  if (!img || !url)
    return (
      <>
        <Rect width={e.w} height={e.h} fill="#5c786f" />
        <Text
          text={url ? "…" : "+ Photo"}
          fill="#fffaf1"
          align="center"
          y={e.h / 2 - 3}
          width={e.w}
          fontSize={Math.min(6, e.w / 7)}
        />
      </>
    );
  const a = b.library.find((a) => e.asset && key(e.asset) === key(a.asset));
  const g = geometry(e, a ?? img);
  return (
    <Picture
      image={img}
      width={g.w}
      height={g.h}
      x={g.cx}
      y={g.cy}
      offsetX={g.w / 2}
      offsetY={g.h / 2}
      rotation={e.angle}
      scaleX={e.flipX ? -1 : 1}
      scaleY={e.flipY ? -1 : 1}
    />
  );
}
export default function Canvas({
  side,
  b,
  index,
  pair,
  zoom,
  guides,
  selected,
  select,
  update,
  drop,
}: CanvasProps) {
  const sides =
      index === 0 && !pair
        ? [
            {
              p: side === b.back.id ? b.back : b.front,
              span: b.widthMm,
              offset: 0,
            },
          ]
        : surfaces(b, index, pair),
    w = sides.reduce((s, x) => s + x.span, 0),
    h = b.heightMm,
    m = spec.bleed,
    ref = useRef<HTMLDivElement>(null),
    stage = useRef<Konva.Stage>(null),
    tr = useRef<Konva.Transformer>(null),
    [size, resize] = useState([500, 420]),
    [snap, set] = useState<number>();
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      resize([e.contentRect.width, e.contentRect.height]),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = stage.current?.findOne("#n" + selected);
    tr.current?.nodes(node ? [node] : []);
  }, [selected, b, pair, index]);
  const scale = Math.max(
    0.1,
    Math.min((size[0] - 26) / (w + 2 * m), (size[1] - 26) / (h + 2 * m)) * zoom,
  );
  return (
    <div
      ref={ref}
      className="draftboard"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        const k = e.dataTransfer.getData("photo");
        if (!k || !stage.current) return;
        e.preventDefault();
        stage.current.setPointersPositions(e.nativeEvent);
        const point = stage.current.getPointerPosition();
        const hit = point && stage.current.getIntersection(point);
        drop(hit?.findAncestor(".item")?.id().slice(1) ?? "", k);
      }}
    >
      <Stage
        ref={stage}
        width={(w + 2 * m) * scale}
        height={(h + 2 * m) * scale}
        scaleX={scale}
        scaleY={scale}
      >
        <Layer x={m} y={m}>
          {sides.map(({ p, offset, span }) => (
            <Rect
              key={p.id + "bg"}
              x={offset}
              width={span}
              height={h}
              fill={p.bg}
              onTap={() => select(p.id, "")}
              onClick={() => select(p.id, "")}
            />
          ))}
          {sides.map(({ p, offset, span }, j) => {
            const spine = p === b.spine,
              partner = j === 1 && index > 0;
            return (
              <Group key={p.id} x={offset}>
                {spine
                  ? printable(b) && (
                      <Text
                        x={span / 2 + p.items[0].size / 2}
                        y={6}
                        rotation={90}
                        width={h - 12}
                        align="center"
                        text={p.items[0].text}
                        fontFamily={p.items[0].font}
                        fontSize={p.items[0].size}
                        fill={p.items[0].color}
                      />
                    )
                  : visibleItems(b, p)
                      .filter((e) => !(partner && e.across))
                      .map((e) => {
                        const pan = !!e.across,
                          lock = pan || e.bleed;
                        return (
                          <Group
                            key={e.id}
                            x={e.x}
                            y={e.y}
                            id={"n" + e.id}
                            name="item"
                            draggable={!lock}
                            onTap={() => select(p.id, e.id)}
                            onClick={() => select(p.id, e.id)}
                            onDragStart={() => select(p.id, e.id)}
                            onDragMove={(ev) => {
                              const node = ev.target;
                              const x = [
                                spec.safe,
                                span / 2 - e.w / 2,
                                span - spec.safe - e.w,
                              ].find((a) => Math.abs(a - node.x()) < 2);
                              if (x !== undefined) node.x(x);
                              set(x === undefined ? undefined : offset + x);
                              const y = (h - e.h) / 2;
                              if (Math.abs(node.y() - y) < 2) node.y(y);
                            }}
                            onDragEnd={(ev) => {
                              set(undefined);
                              update(e.id, {
                                x: Math.max(
                                  -m,
                                  Math.min(span - e.w + m, ev.target.x()),
                                ),
                                y: Math.max(
                                  -m,
                                  Math.min(h - e.h + m, ev.target.y()),
                                ),
                              });
                            }}
                            onTransformEnd={(ev) => {
                              const t = ev.target;
                              const width = Math.min(
                                  span + 2 * m,
                                  Math.max(5, e.w * t.scaleX()),
                                ),
                                height = Math.min(
                                  h + 2 * m,
                                  Math.max(5, e.h * t.scaleY()),
                                );
                              t.scale({ x: 1, y: 1 });
                              update(e.id, {
                                x: Math.min(
                                  span + m - width,
                                  Math.max(-m, t.x()),
                                ),
                                y: Math.min(
                                  h + m - height,
                                  Math.max(-m, t.y()),
                                ),
                                w: width,
                                h: height,
                              });
                            }}
                          >
                            <Rect width={e.w} height={e.h} fill="transparent" />
                            <Group
                              listening={false}
                              clipWidth={e.w}
                              clipHeight={e.h}
                            >
                              <Artwork e={e} b={b} />
                            </Group>
                            {selected === e.id && (
                              <Rect
                                listening={false}
                                width={e.w}
                                height={e.h}
                                stroke="#c94329"
                                strokeWidth={1 / scale}
                              />
                            )}
                          </Group>
                        );
                      })}
              </Group>
            );
          })}
          {sides.map(({ offset, span, p }, j) => (
            <Group listening={false} x={offset} key={"guide" + p.id}>
              {guides.gutter && index > 0 && (
                <Rect
                  x={
                    j === 1 || (sides.length === 1 && topRight(b, index))
                      ? 0
                      : span - rules[b.binding].gutter
                  }
                  width={rules[b.binding].gutter}
                  height={h}
                  fill="#ae513c33"
                />
              )}
              {guides.safe && p !== b.spine && (
                <Rect
                  x={spec.safe}
                  y={spec.safe}
                  width={span - 2 * spec.safe}
                  height={h - 2 * spec.safe}
                  dash={[2, 2]}
                  stroke="#267b7b"
                  strokeWidth={1 / scale}
                />
              )}
              {(guides.trim || (p === b.spine && guides.spine)) && (
                <Rect
                  width={span}
                  height={h}
                  stroke="#43332a"
                  strokeWidth={1 / scale}
                />
              )}
            </Group>
          ))}
          {guides.bleed && (
            <Rect
              listening={false}
              x={-m}
              y={-m}
              width={w + 2 * m}
              height={h + 2 * m}
              stroke="#c94329"
              dash={[2, 1]}
              strokeWidth={2 / scale}
            />
          )}
          {snap !== undefined && (
            <Line
              points={[snap, 0, snap, h]}
              stroke="#c94329"
              strokeWidth={1 / scale}
            />
          )}
          <Transformer
            ref={tr}
            rotateEnabled={false}
            flipEnabled={false}
            keepRatio={false}
            resizeEnabled={
              !sides.some((s) =>
                visibleItems(b, s.p).some((e) => e.id === selected && e.bleed),
              )
            }
            anchorSize={12}
            borderStroke="#c94329"
          />
        </Layer>
      </Stage>
    </div>
  );
}
import { topology } from "@/lib/engine";
function topRight(b: Book, index: number) {
  return topology(b)[index - 1]?.side === "right";
}
