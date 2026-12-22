import Circle from "@/components/icons/Circle";
import Rhombus from "@/components/icons/Rhombus";
import Square from "@/components/icons/Square";
import Triangle from "@/components/icons/Triangle";

/** Shape and color of each answer, in order. */
export const TILES = [
  { Icon: Triangle, className: "tile-red" },
  { Icon: Rhombus, className: "tile-gold" },
  { Icon: Circle, className: "tile-blue" },
  { Icon: Square, className: "tile-green" },
] as const;

export const tileFor = (index: number) => TILES[index % TILES.length];
