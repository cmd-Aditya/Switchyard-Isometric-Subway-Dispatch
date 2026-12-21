import { useMemo, useState } from 'react';
import { boardBounds, edgeAngle, project, TILE_H, TILE_W, TRACK_LIFT, trackPoint } from '../game/iso';
import { indexNodes, sortSwitches } from '../game/engine';
import { GameState, LineKey, LINES, Phase, TrackNode } from '../game/types';
import { ShapeGlyph } from './ShapeGlyph';

interface BoardProps {
  state: GameState;
  selectedSwitch: string | null;
  onToggleSwitch: (id: string) => void;
  onSelectSwitch: (id: string) => void;
  phase: Phase;
}

interface EdgeVisual {
  key: string;
  from: TrackNode;
  to: TrackNode;
  switchId: string | null;
  outletIndex: number;
}

const INK = '#243444';
const SIGNAL = '#F5C518';

export function Board({ state, selectedSwitch, onToggleSwitch, onSelectSwitch, phase }: BoardProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const level = state.level;
  const byId = useMemo(() => indexNodes(level), [level]);
  const bounds = useMemo(() => boardBounds(level.nodes), [level]);
  const switches = useMemo(() => sortSwitches(level), [level]);
  const switchNumbers = useMemo(() => new Map(switches.map((s, i) => [s.id, i + 1])), [switches]);
  const activeLines = useMemo(() => {
    const set = new Set<LineKey>();
    for (const node of level.nodes) if (node.type === 'dest' && node.line) set.add(node.line);
    return Array.from(set);
  }, [level]);

  const edges = useMemo<EdgeVisual[]>(() => {
    const seen = new Set<string>();
    const list: EdgeVisual[] = [];
    for (const node of level.nodes) {
      node.out.forEach((targetId, outletIndex) => {
        const target = byId.get(targetId);
        if (!target) return;
        const key = [node.id, target.id].sort().join('|');
        if (seen.has(key)) return;
        seen.add(key);
        list.push({
          key,
          from: node,
          to: target,
          switchId: node.type === 'switch' ? node.id : null,
          outletIndex,
        });
      });
    }
    return list;
  }, [level, byId]);

  const sortedNodes = useMemo(
    () =>
      [...level.nodes].sort((a, b) => {
        const pa = project(a.gx, a.gy);
        const pb = project(b.gx, b.gy);
        return pa.y - pb.y || pa.x - pb.x;
      }),
    [level],
  );

  const sortedTrains = useMemo(() => {
    return state.trains
      .map((train) => {
        const from = byId.get(train.fromId);
        const to = byId.get(train.toId);
        if (!from || !to) return null;
        const gx = from.gx + (to.gx - from.gx) * train.t;
        const gy = from.gy + (to.gy - from.gy) * train.t;
        const a = trackPoint(from.gx, from.gy);
        const b = trackPoint(to.gx, to.gy);
        return {
          train,
          from,
          to,
          x: a.x + (b.x - a.x) * train.t,
          y: a.y + (b.y - a.y) * train.t - TRACK_LIFT,
          angle: edgeAngle(from, to),
          depth: gx + gy,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.depth - b.depth);
  }, [state.trains, byId]);

  // Slab geometry
  const minGx = Math.min(...level.nodes.map((n) => n.gx)) - 0.8;
  const maxGx = Math.max(...level.nodes.map((n) => n.gx)) + 0.8;
  const minGy = Math.min(...level.nodes.map((n) => n.gy)) - 0.8;
  const maxGy = Math.max(...level.nodes.map((n) => n.gy)) + 0.8;
  const slabA = project(minGx, minGy);
  const slabB = project(maxGx, minGy);
  const slabC = project(maxGx, maxGy);
  const slabD = project(minGx, maxGy);
  const slabDepth = 18;
  const poly = (pts: { x: number; y: number }[]) => pts.map((p) => `${p.x},${p.y}`).join(' ');

  const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (let gx = Math.ceil(minGx); gx <= Math.floor(maxGx); gx++) {
    const p1 = project(gx, minGy);
    const p2 = project(gx, maxGy);
    gridLines.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
  }
  for (let gy = Math.ceil(minGy); gy <= Math.floor(maxGy); gy++) {
    const p1 = project(minGx, gy);
    const p2 = project(maxGx, gy);
    gridLines.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
  }

  return (
    <svg
      className="board-svg"
      viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Isometric subway map: ${level.name}`}
    >
      <defs>
        <linearGradient id="slabTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6F2E8" />
          <stop offset="100%" stopColor="#ECE6D7" />
        </linearGradient>
        <linearGradient id="slabLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D6CEBB" />
          <stop offset="100%" stopColor="#C2B9A3" />
        </linearGradient>
        <linearGradient id="slabRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFC6B2" />
          <stop offset="100%" stopColor="#B8AE98" />
        </linearGradient>
        <filter id="boardShadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#304052" floodOpacity="0.16" />
        </filter>
      </defs>

      {/* Base city-block slab */}
      <g filter="url(#boardShadow)">
        <polygon
          points={poly([slabB, slabC, { x: slabC.x, y: slabC.y + slabDepth }, { x: slabB.x, y: slabB.y + slabDepth }])}
          fill="url(#slabRight)"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon
          points={poly([slabD, slabC, { x: slabC.x, y: slabC.y + slabDepth }, { x: slabD.x, y: slabD.y + slabDepth }])}
          fill="url(#slabLeft)"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon points={poly([slabA, slabB, slabC, slabD])} fill="url(#slabTop)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      </g>

      {/* Schematic grid */}
      <g stroke="#CFC7B5" strokeWidth="1" opacity="0.7">
        {gridLines.map((line, i) => (
          <line key={i} {...line} />
        ))}
      </g>
      <text
        x={slabD.x + 26}
        y={slabD.y + slabDepth - 2}
        fill="#857D6C"
        fontSize="8"
        fontFamily="'IBM Plex Mono', ui-monospace, monospace"
        letterSpacing="1.6"
      >
        SEC {String(state.levelNumber).padStart(2, '0')} · {level.name}
      </text>

      {/* Track beds & rails */}
      <g>
        {edges.map((edge) => {
          const a = trackPoint(edge.from.gx, edge.from.gy);
          const b = trackPoint(edge.to.gx, edge.to.gy);
          const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          const rad = (angle * Math.PI) / 180;
          const isSwitchOutlet = edge.switchId !== null;
          const active = !isSwitchOutlet || state.switches[edge.switchId!] === edge.outletIndex;
          const perpX = -Math.sin(rad);
          const perpY = Math.cos(rad);
          const sleepers = [0.26, 0.5, 0.74].map((f) => ({
            x: a.x + (b.x - a.x) * f,
            y: a.y + (b.y - a.y) * f,
          }));
          const chevron = {
            x: a.x + (b.x - a.x) * 0.62,
            y: a.y + (b.y - a.y) * 0.62,
          };
          return (
            <g key={edge.key}>
              <line x1={a.x} y1={a.y + 7} x2={b.x} y2={b.y + 7} stroke="#6E6757" strokeOpacity="0.2" strokeWidth="26" strokeLinecap="round" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#D5CEBC" strokeWidth="24" strokeLinecap="round" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FBF9F3" strokeWidth="19" strokeLinecap="round" />
              {active &&
                sleepers.map((s, i) => (
                  <line
                    key={i}
                    x1={s.x - perpX * 8}
                    y1={s.y - perpY * 8}
                    x2={s.x + perpX * 8}
                    y2={s.y + perpY * 8}
                    stroke="#968E7C"
                    strokeWidth="2.2"
                    opacity="0.65"
                  />
                ))}
              {isSwitchOutlet && !active ? (
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#C4BDAE" strokeWidth="8" strokeLinecap="round" strokeDasharray="4 6" />
              ) : (
                <>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth="10.5" strokeLinecap="round" />
                  {!isSwitchOutlet && (
                    <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${angle})`}>
                      <path d="M -3,-3.5 L 3.5,0 L -3,3.5 Z" fill="#FBF9F3" opacity="0.65" />
                    </g>
                  )}
                  {isSwitchOutlet && (
                    <>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={SIGNAL}
                        strokeWidth="3.4"
                        strokeLinecap="round"
                        strokeDasharray="11 9"
                        className="flow-dash"
                        opacity={hovered === edge.switchId || selectedSwitch === edge.switchId ? 1 : 0.85}
                      />
                      <g transform={`translate(${chevron.x} ${chevron.y}) rotate(${angle})`}>
                        <path d="M -4,-5 L 5,0 L -4,5 Z" fill={SIGNAL} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
                      </g>
                    </>
                  )}
                </>
              )}
            </g>
          );
        })}
      </g>

      {/* Nodes (painters order by isometric depth) */}
      <g>
        {sortedNodes.map((node) => {
          const p = project(node.gx, node.gy);
          const tp = trackPoint(node.gx, node.gy);
          const key = node.id;
          if (node.type === 'cross') {
            return (
              <g key={key}>
                <ellipse cx={p.x} cy={p.y + 3} rx="26" ry="12" fill="#1E293B" opacity="0.12" />
                <polygon
                  points={poly([
                    { x: p.x, y: p.y - 16 },
                    { x: p.x + 32, y: p.y },
                    { x: p.x, y: p.y + 16 },
                    { x: p.x - 32, y: p.y },
                  ])}
                  fill="#F8F5EC"
                  stroke={INK}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <line x1={p.x - 18} y1={p.y - 7} x2={p.x + 18} y2={p.y + 7} stroke={INK} strokeWidth="4" strokeLinecap="round" opacity="0.75" />
                <line x1={p.x - 18} y1={p.y + 7} x2={p.x + 18} y2={p.y - 7} stroke="#FBF9F3" strokeWidth="5" strokeLinecap="round" />
                <line x1={p.x - 18} y1={p.y + 7} x2={p.x + 18} y2={p.y - 7} stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
                <text
                  x={p.x}
                  y={p.y + 28}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                  letterSpacing="1"
                  fill="#7E7666"
                >
                  OVERPASS
                </text>
              </g>
            );
          }
          if (node.type === 'merge') {
            return (
              <g key={key}>
                <ellipse cx={tp.x} cy={tp.y + 3} rx="12" ry="7" fill="#1E293B" opacity="0.14" />
                <ellipse cx={tp.x} cy={tp.y} rx="11" ry="6" fill="#FBF9F3" stroke={INK} strokeWidth="1.6" />
              </g>
            );
          }
          if (node.type === 'switch') {
            const num = switchNumbers.get(node.id) ?? 1;
            const activeIdx = state.switches[node.id] ?? 0;
            const target = byId.get(node.out[activeIdx]);
            const angle = target
              ? (Math.atan2(trackPoint(target.gx, target.gy).y - tp.y, trackPoint(target.gx, target.gy).x - tp.x) * 180) /
                Math.PI
              : 0;
            const isSelected = selectedSwitch === node.id;
            const isHovered = hovered === node.id;
            return (
              <g key={key}>
                <ellipse cx={tp.x} cy={tp.y + 6} rx="26" ry="13" fill="#1E293B" opacity="0.16" />
                <ellipse cx={tp.x} cy={tp.y} rx="22" ry="12.5" fill="#FBF9F3" stroke={INK} strokeWidth="2" />
                <ellipse cx={tp.x} cy={tp.y} rx="13" ry="7.5" fill={INK} />
                {(isSelected || isHovered) && (
                  <ellipse
                    cx={tp.x}
                    cy={tp.y}
                    rx="31"
                    ry="18"
                    fill="none"
                    stroke={SIGNAL}
                    strokeWidth="2.4"
                    strokeDasharray="5 4"
                    className={isSelected ? 'sel-ring' : ''}
                  />
                )}
                <g
                  className="switch-lever"
                  transform={`translate(${tp.x} ${tp.y}) rotate(${angle})`}
                >
                  <line x1="0" y1="0" x2="23" y2="0" stroke={SIGNAL} strokeWidth="5.5" strokeLinecap="round" />
                  <circle cx="23" cy="0" r="6.5" fill={SIGNAL} stroke={INK} strokeWidth="2" />
                  <circle cx="0" cy="0" r="4.2" fill="#FBF9F3" stroke={INK} strokeWidth="1.4" />
                </g>
                <g transform={`translate(${tp.x - 32} ${tp.y - 30})`}>
                  <rect
                    x="-10"
                    y="-10"
                    width="20"
                    height="20"
                    rx="5.5"
                    fill={isSelected ? SIGNAL : '#FBF9F3'}
                    stroke={INK}
                    strokeWidth="1.7"
                  />
                  <text
                    x="0"
                    y="3.6"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                    fill={INK}
                  >
                    {num}
                  </text>
                </g>
              </g>
            );
          }
          if (node.type === 'source') {
            const src = state.sources.find((s) => s.id === node.id);
            const nextLine = src?.nextLine ? LINES[src.nextLine] : null;
            const progress = src ? 1 - Math.max(0, Math.min(1, src.timer / src.interval)) : 0;
            return (
              <g key={key}>
                <ellipse cx={p.x} cy={p.y + 5} rx="40" ry="17" fill="#1E293B" opacity="0.15" />
                {/* platform */}
                <polygon
                  points={poly([
                    { x: p.x, y: p.y - 17 },
                    { x: p.x + 38, y: p.y },
                    { x: p.x, y: p.y + 17 },
                    { x: p.x - 38, y: p.y },
                  ])}
                  fill="#E7E0CE"
                  stroke={INK}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <polygon
                  points={poly([
                    { x: p.x - 38, y: p.y },
                    { x: p.x, y: p.y + 17 },
                    { x: p.x, y: p.y + 24 },
                    { x: p.x - 38, y: p.y + 7 },
                  ])}
                  fill="#C9C0AC"
                  stroke={INK}
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <polygon
                  points={poly([
                    { x: p.x + 38, y: p.y },
                    { x: p.x, y: p.y + 17 },
                    { x: p.x, y: p.y + 24 },
                    { x: p.x + 38, y: p.y + 7 },
                  ])}
                  fill="#BAB09A"
                  stroke={INK}
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {/* depot building */}
                <g transform={`translate(${p.x} ${p.y - 18})`}>
                  <polygon points="-24,0 0,-12 0,14 -24,2" fill="#F6F2E8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
                  <polygon points="0,-12 24,0 24,14 0,14" fill="#E2DAC7" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
                  <polygon points="-26,-2 0,-15 26,-2 0,11" fill="#2C3F52" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
                  <line x1="-15" y1="-3" x2="0" y2="5" stroke="#476077" strokeWidth="1.2" />
                  <rect x="8" y="2" width="8" height="8" rx="1.5" fill="#F5C518" stroke={INK} strokeWidth="1" />
                </g>
                {/* station name */}
                <g transform={`translate(${p.x} ${p.y - 62})`}>
                  <rect x="-34" y="-10" width="68" height="20" rx="5" fill="#FBF9F3" stroke={INK} strokeWidth="1.6" />
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    letterSpacing="1.4"
                    fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                    fill={INK}
                  >
                    {node.label ?? 'DEPOT'}
                  </text>
                </g>
                {/* next train preview */}
                {nextLine && (
                  <g transform={`translate(${p.x + 36} ${p.y - 54})`}>
                    <circle r="16.5" fill="none" stroke={nextLine.color} strokeWidth="2" opacity="0.3" />
                    <circle
                      r="16.5"
                      fill="none"
                      stroke={nextLine.color}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeDasharray={`${(progress * 103.7).toFixed(1)} 103.7`}
                      transform="rotate(-90)"
                    />
                    <circle r="11.5" fill="#FBF9F3" stroke={nextLine.color} strokeWidth="2.6" />
                    <g transform="translate(0 0)">
                      <ShapeGlyph shape={nextLine.shape} color={nextLine.color} size={10} />
                    </g>
                  </g>
                )}
              </g>
            );
          }
          if (node.type === 'dest' && node.line) {
            const line = LINES[node.line];
            return (
              <g key={key}>
                <ellipse cx={p.x} cy={p.y + 5} rx="42" ry="18" fill="#1E293B" opacity="0.15" />
                <polygon
                  points={poly([
                    { x: p.x - 40, y: p.y },
                    { x: p.x, y: p.y + 20 },
                    { x: p.x, y: p.y + 28 },
                    { x: p.x - 40, y: p.y + 8 },
                  ])}
                  fill={line.dark}
                  stroke={INK}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={poly([
                    { x: p.x + 40, y: p.y },
                    { x: p.x, y: p.y + 20 },
                    { x: p.x, y: p.y + 28 },
                    { x: p.x + 40, y: p.y + 8 },
                  ])}
                  fill={line.color}
                  stroke={INK}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={poly([
                    { x: p.x, y: p.y - 20 },
                    { x: p.x + 40, y: p.y },
                    { x: p.x, y: p.y + 20 },
                    { x: p.x - 40, y: p.y },
                  ])}
                  fill="#FAF7EF"
                  stroke={INK}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {/* platform guide stripe */}
                <line x1={p.x - 25} y1={p.y - 1} x2={p.x + 25} y2={p.y - 1} stroke={line.color} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
                {/* canopy */}
                <line x1={p.x - 14} y1={p.y - 6} x2={p.x - 14} y2={p.y - 26} stroke={INK} strokeWidth="2" />
                <line x1={p.x + 14} y1={p.y - 6} x2={p.x + 14} y2={p.y - 26} stroke={INK} strokeWidth="2" />
                <rect x={p.x - 22} y={p.y - 33} width="44" height="7" rx="2.5" fill={line.color} stroke={INK} strokeWidth="1.5" />
                {/* roundel sign */}
                <line x1={p.x + 30} y1={p.y + 2} x2={p.x + 30} y2={p.y - 40} stroke={INK} strokeWidth="2" />
                <circle cx={p.x + 30} cy={p.y - 51} r="13" fill="#FBF9F3" stroke={line.color} strokeWidth="3.4" />
                <g transform={`translate(${p.x + 30} ${p.y - 51})`}>
                  <ShapeGlyph shape={line.shape} color={line.color} size={11} />
                </g>
                {/* station nameplate */}
                <g transform={`translate(${p.x} ${p.y + 40})`}>
                  <rect x="-32" y="-9" width="64" height="18" rx="5" fill="#FBF9F3" stroke={INK} strokeWidth="1.5" />
                  <text
                    x="0"
                    y="3.2"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    letterSpacing="1.1"
                    fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                    fill={INK}
                  >
                    {line.station}
                  </text>
                </g>
              </g>
            );
          }
          return null;
        })}
      </g>

      {/* Switch hit targets (always on top of track & station artwork) */}
      <g>
        {switches.map((node) => {
          const tp = trackPoint(node.gx, node.gy);
          return (
            <ellipse
              key={`hit-${node.id}`}
              cx={tp.x}
              cy={tp.y - 2}
              rx="36"
              ry="25"
              fill="transparent"
              className="switch-hit"
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectSwitch(node.id);
                onToggleSwitch(node.id);
              }}
              onMouseEnter={() => setHovered(node.id)}
              onMouseLeave={() => setHovered((cur) => (cur === node.id ? null : cur))}
            />
          );
        })}
      </g>

      {/* Trains */}
      <g>
        {sortedTrains.map(({ train, x, y, angle }) => {
          const line = LINES[train.line];
          return (
            <g key={train.id} transform={`translate(${x} ${y})`} pointerEvents="none">
              <ellipse cx="0" cy="11" rx="20" ry="6.5" fill="#1E293B" opacity="0.2" />
              <g transform={`rotate(${angle})`}>
                <rect x="-18" y="-3" width="36" height="14" rx="4" fill={line.dark} stroke={INK} strokeWidth="1.4" />
                <rect x="-18" y="-10" width="36" height="14" rx="4" fill={line.color} stroke={INK} strokeWidth="1.7" />
                <rect x="-15" y="-8.5" width="30" height="3.4" rx="1.7" fill="#FFFFFF" opacity="0.4" />
                {[-11, -2, 7].map((wx) => (
                  <rect key={wx} x={wx} y="-6.3" width="6" height="5" rx="1" fill="#182735" opacity="0.88" />
                ))}
                <circle cx="15" cy="-3" r="1.6" fill="#FEF3C7" />
              </g>
              <line x1="0" y1="-12" x2="0" y2="-22" stroke={INK} strokeWidth="1" opacity="0.45" />
              <circle cx="0" cy="-30" r="10.5" fill="#FBF9F3" stroke={line.color} strokeWidth="2.6" />
              <g transform="translate(0 -30)">
                <ShapeGlyph shape={line.shape} color={line.color} size={9} />
              </g>
            </g>
          );
        })}
      </g>

      {/* Particles */}
      <g pointerEvents="none">
        {state.particles.map((p) => {
          const opacity = Math.max(0, Math.min(1, p.life / p.maxLife));
          if (p.text) {
            return (
              <text
                key={p.id}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                fill={p.color}
                stroke="#FBF9F3"
                strokeWidth="3.5"
                paintOrder="stroke"
                opacity={opacity}
              >
                {p.text}
              </text>
            );
          }
          return (
            <rect
              key={p.id}
              x={p.x - 3}
              y={p.y - 3}
              width="6"
              height="6"
              fill={p.color}
              stroke={INK}
              strokeWidth="0.7"
              transform={`rotate(45 ${p.x} ${p.y})`}
              opacity={opacity}
            />
          );
        })}
      </g>

      {/* Subtle legend chip in the empty paper margin */}
      <g transform={`translate(${bounds.minX + 18} ${bounds.minY + 22})`} opacity={phase === 'title' ? 0.45 : 0.9}>
        <text
          x="0"
          y="0"
          fontSize="8"
          fontFamily="'IBM Plex Mono', ui-monospace, monospace"
          letterSpacing="1.2"
          fill="#8A8270"
        >
          ACTIVE LINES
        </text>
        <g transform="translate(6 14)">
          {activeLines.map((key, i) => (
            <g key={key} transform={`translate(${i * 20} 0)`}>
              <ShapeGlyph shape={LINES[key].shape} color={LINES[key].color} size={11} />
            </g>
          ))}
        </g>
      </g>
      <text
        x={slabA.x}
        y={slabA.y - 12}
        textAnchor="middle"
        fontSize="8"
        fontFamily="'IBM Plex Mono', ui-monospace, monospace"
        letterSpacing="1.4"
        fill="#9A9280"
      >
        ▲ NORTH
      </text>
      {/* Keep dimensions referenced for clarity */}
      <desc>{`${TILE_W}x${TILE_H} isometric grid`}</desc>
    </svg>
  );
}
