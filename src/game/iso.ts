import { TrackNode } from './types';

export const TILE_W = 96;
export const TILE_H = 48;
export const TRACK_LIFT = 6;

export interface Point {
  x: number;
  y: number;
}

export function project(gx: number, gy: number): Point {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2),
  };
}

export function trackPoint(gx: number, gy: number): Point {
  const p = project(gx, gy);
  return { x: p.x, y: p.y - TRACK_LIFT };
}

export function edgeAngle(from: TrackNode, to: TrackNode): number {
  const a = trackPoint(from.gx, from.gy);
  const b = trackPoint(to.gx, to.gy);
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function boardBounds(nodes: TrackNode[]): Bounds {
  let minGx = Infinity;
  let maxGx = -Infinity;
  let minGy = Infinity;
  let maxGy = -Infinity;
  for (const node of nodes) {
    minGx = Math.min(minGx, node.gx);
    maxGx = Math.max(maxGx, node.gx);
    minGy = Math.min(minGy, node.gy);
    maxGy = Math.max(maxGy, node.gy);
  }
  const corners = [
    project(minGx - 0.75, minGy - 0.75),
    project(maxGx + 0.75, minGy - 0.75),
    project(minGx - 0.75, maxGy + 0.75),
    project(maxGx + 0.75, maxGy + 0.75),
  ];
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const minX = Math.min(...xs) - 58;
  const maxX = Math.max(...xs) + 58;
  const minY = Math.min(...ys) - 86;
  const maxY = Math.max(...ys) + 74;
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}
