"use client";
import { Stage, Layer, Rect, Text } from "react-konva";
import type { Book } from "@/lib/document";
export default function Trim({ b }: { b: Book }) {
  const width = 210,
    height = (width * b.heightMm) / b.widthMm;
  return (
    <Stage width={width} height={height}>
      <Layer>
        <Rect width={width} height={height} fill="#fffaf0" />
        <Rect
          x={12}
          y={12}
          width={width - 24}
          height={height - 24}
          stroke="#267b7b"
          dash={[4, 4]}
        />
        <Text
          y={height / 2}
          align="center"
          width={width}
          text={b.widthMm + " × " + b.heightMm + " mm"}
          fill="#103e2b"
        />
      </Layer>
    </Stage>
  );
}
