import { LevelDef, LineKey, TrackNode } from './types';

function n(
  id: string,
  gx: number,
  gy: number,
  type: TrackNode['type'],
  out: string[] = [],
  line?: LineKey,
  label?: string,
): TrackNode {
  return { id, gx, gy, type, out, line, label };
}

const TEMPLATES: LevelDef[] = [
  {
    name: 'FIRST SHIFT',
    subtitle: 'One junction · two destinations',
    quota: 6,
    speed: 1.25,
    spawnInterval: 2.9,
    prep: 2.2,
    nodes: [
      n('s1', 0, 2, 'source', ['t1'], undefined, 'DEPOT'),
      n('t1', 1, 2, 'line', ['j1']),
      n('j1', 2, 2, 'switch', ['u1', 'd1']),
      n('u1', 2, 1, 'line', ['dR']),
      n('dR', 2, 0, 'dest', [], 'red'),
      n('d1', 2, 3, 'line', ['dB']),
      n('dB', 2, 4, 'dest', [], 'blue'),
    ],
  },
  {
    name: 'BRANCH LINE',
    subtitle: 'Chain two switches to reach three lines',
    quota: 8,
    speed: 1.35,
    spawnInterval: 2.55,
    prep: 2.1,
    nodes: [
      n('s1', 0, 3, 'source', ['t1'], undefined, 'DEPOT'),
      n('t1', 1, 3, 'line', ['j1']),
      n('j1', 2, 3, 'switch', ['u1', 't2']),
      n('u1', 2, 2, 'line', ['dR']),
      n('dR', 2, 1, 'dest', [], 'red'),
      n('t2', 3, 3, 'line', ['j2']),
      n('j2', 4, 3, 'switch', ['u2', 'd2']),
      n('u2', 4, 2, 'line', ['dB']),
      n('dB', 4, 1, 'dest', [], 'blue'),
      n('d2', 4, 4, 'line', ['dG']),
      n('dG', 4, 5, 'dest', [], 'green'),
    ],
  },
  {
    name: 'LEVEL CROSSING',
    subtitle: 'Two depots · trains pass straight over',
    quota: 10,
    speed: 1.45,
    spawnInterval: 3.25,
    prep: 2.2,
    nodes: [
      n('s1', 0, 1, 'source', ['j1'], undefined, 'WEST'),
      n('j1', 1, 1, 'switch', ['e1', 'v1']),
      n('e1', 2, 1, 'line', ['dR']),
      n('dR', 3, 1, 'dest', [], 'red'),
      n('v1', 1, 2, 'line', ['c1']),
      n('c1', 1, 3, 'cross', ['v2', 'h2']),
      n('v2', 1, 4, 'line', ['dB']),
      n('dB', 1, 5, 'dest', [], 'blue'),
      n('s2', 0, 3, 'source', ['c1'], undefined, 'SOUTH'),
      n('h2', 2, 3, 'line', ['j2']),
      n('j2', 3, 3, 'switch', ['u2', 'd2']),
      n('u2', 3, 2, 'line', ['dG']),
      n('dG', 4, 2, 'dest', [], 'green'),
      n('d2', 3, 4, 'line', ['dA']),
      n('dA', 4, 4, 'dest', [], 'amber'),
    ],
  },
  {
    name: 'THE DIAMOND',
    subtitle: 'Merging tracks · four switches',
    quota: 12,
    speed: 1.55,
    spawnInterval: 2.2,
    prep: 2.4,
    nodes: [
      n('s1', 0, 3, 'source', ['j1'], undefined, 'DEPOT'),
      n('j1', 1, 3, 'switch', ['u1', 'd1']),
      n('u1', 1, 2, 'line', ['j2']),
      n('j2', 2, 2, 'switch', ['u2', 'e2']),
      n('u2', 2, 1, 'line', ['dR']),
      n('dR', 3, 1, 'dest', [], 'red'),
      n('e2', 3, 2, 'line', ['m1']),
      n('m1', 3, 3, 'merge', ['dG']),
      n('dG', 4, 3, 'dest', [], 'green'),
      n('d1', 1, 4, 'line', ['j3']),
      n('j3', 2, 4, 'switch', ['u3', 'd3']),
      n('u3', 2, 3, 'line', ['m1']),
      n('d3', 2, 5, 'line', ['j4']),
      n('j4', 3, 5, 'switch', ['u4', 'e4']),
      n('u4', 3, 4, 'line', ['dT']),
      n('dT', 4, 4, 'dest', [], 'teal'),
      n('e4', 4, 5, 'dest', [], 'amber'),
    ],
  },
  {
    name: 'TWIN TERMINALS',
    subtitle: 'Two depots · shared interchange',
    quota: 12,
    speed: 1.65,
    spawnInterval: 3.05,
    prep: 2.4,
    nodes: [
      n('s1', 0, 1, 'source', ['j1'], undefined, 'NORTH'),
      n('j1', 1, 1, 'switch', ['e1', 'v1']),
      n('e1', 2, 1, 'line', ['dR']),
      n('dR', 3, 1, 'dest', [], 'red'),
      n('v1', 1, 2, 'line', ['c1']),
      n('c1', 1, 3, 'cross', ['v2', 'h2']),
      n('v2', 1, 4, 'line', ['dB']),
      n('dB', 1, 5, 'dest', [], 'blue'),
      n('s2', 0, 3, 'source', ['c1'], undefined, 'SOUTH'),
      n('h2', 2, 3, 'line', ['j2']),
      n('j2', 3, 3, 'switch', ['u2', 'd2']),
      n('u2', 3, 2, 'line', ['j3']),
      n('j3', 4, 2, 'switch', ['u3', 'e3']),
      n('u3', 4, 1, 'line', ['dG']),
      n('dG', 5, 1, 'dest', [], 'green'),
      n('e3', 5, 2, 'line', ['m1']),
      n('m1', 5, 3, 'merge', ['dA']),
      n('dA', 6, 3, 'dest', [], 'amber'),
      n('d2', 3, 4, 'line', ['t3']),
      n('t3', 4, 4, 'line', ['m2']),
      n('m2', 5, 4, 'merge', ['m1']),
    ],
  },
  {
    name: 'GRAND JUNCTION',
    subtitle: 'Five switches · six termini',
    quota: 14,
    speed: 1.75,
    spawnInterval: 1.95,
    prep: 2.6,
    nodes: [
      n('s1', 0, 3, 'source', ['j1'], undefined, 'CENTRAL'),
      n('j1', 1, 3, 'switch', ['n1', 'e1']),
      n('n1', 1, 2, 'line', ['j2']),
      n('j2', 2, 2, 'switch', ['n2', 'e2']),
      n('n2', 2, 1, 'line', ['dR']),
      n('dR', 3, 1, 'dest', [], 'red'),
      n('e2', 3, 2, 'line', ['c1']),
      n('e1', 2, 3, 'line', ['c1']),
      n('c1', 3, 3, 'cross', ['vS', 'hE']),
      n('vS', 3, 4, 'line', ['j3']),
      n('j3', 3, 5, 'switch', ['w3', 's3']),
      n('w3', 2, 5, 'line', ['dT']),
      n('dT', 1, 5, 'dest', [], 'teal'),
      n('s3', 3, 6, 'line', ['dA']),
      n('dA', 4, 6, 'dest', [], 'amber'),
      n('hE', 4, 3, 'line', ['j4']),
      n('j4', 5, 3, 'switch', ['n4', 's4']),
      n('n4', 5, 2, 'line', ['dB']),
      n('dB', 6, 2, 'dest', [], 'blue'),
      n('s4', 5, 4, 'line', ['j5']),
      n('j5', 5, 5, 'switch', ['w5', 'e5']),
      n('w5', 4, 5, 'line', ['dG']),
      n('dG', 4, 4, 'dest', [], 'green'),
      n('e5', 6, 5, 'line', ['dP']),
      n('dP', 6, 4, 'dest', [], 'purple'),
    ],
  },
  {
    name: 'DOUBLE CROSS',
    subtitle: 'Two crossings · four switches · heavy traffic',
    quota: 16,
    speed: 1.9,
    spawnInterval: 2.55,
    prep: 2.6,
    nodes: [
      n('s1', 0, 1, 'source', ['j1'], undefined, 'WEST'),
      n('j1', 1, 1, 'switch', ['e1', 'v1']),
      n('e1', 2, 1, 'line', ['j2']),
      n('j2', 3, 1, 'switch', ['e2', 's2']),
      n('e2', 4, 1, 'line', ['dR']),
      n('dR', 5, 1, 'dest', [], 'red'),
      n('s2', 3, 2, 'line', ['c2']),
      n('v1', 1, 2, 'line', ['c1']),
      n('c1', 1, 3, 'cross', ['v2', 'h1']),
      n('v2', 1, 4, 'line', ['j3']),
      n('j3', 1, 5, 'switch', ['e3', 's3']),
      n('e3', 2, 5, 'line', ['dP']),
      n('dP', 3, 5, 'dest', [], 'purple'),
      n('s3', 1, 6, 'line', ['dB']),
      n('dB', 2, 6, 'dest', [], 'blue'),
      n('s2src', 0, 3, 'source', ['c1'], undefined, 'EAST'),
      n('h1', 2, 3, 'line', ['c2']),
      n('c2', 3, 3, 'cross', ['dT', 'h2']),
      n('dT', 3, 4, 'dest', [], 'teal'),
      n('h2', 4, 3, 'line', ['j4']),
      n('j4', 5, 3, 'switch', ['n4', 's4']),
      n('n4', 5, 2, 'line', ['dG']),
      n('dG', 6, 2, 'dest', [], 'green'),
      n('s4', 5, 4, 'line', ['dA']),
      n('dA', 6, 4, 'dest', [], 'amber'),
    ],
  },
  {
    name: 'RUSH HOUR',
    subtitle: 'Interwoven depots · all six lines',
    quota: 18,
    speed: 2.0,
    spawnInterval: 2.35,
    prep: 2.6,
    nodes: [
      n('s1', 0, 2, 'source', ['j1'], undefined, 'NORTH'),
      n('j1', 1, 2, 'switch', ['n1', 'e1']),
      n('n1', 1, 1, 'line', ['dR']),
      n('dR', 2, 1, 'dest', [], 'red'),
      n('e1', 2, 2, 'line', ['j2']),
      n('j2', 3, 2, 'switch', ['n2', 's2']),
      n('n2', 3, 1, 'line', ['dB']),
      n('dB', 4, 1, 'dest', [], 'blue'),
      n('s2', 3, 3, 'cross', ['v4', 'h4']),
      n('v4', 3, 4, 'line', ['j4']),
      n('j4', 3, 5, 'switch', ['w4', 's4']),
      n('w4', 2, 5, 'line', ['dT']),
      n('dT', 1, 5, 'dest', [], 'teal'),
      n('s4', 3, 6, 'line', ['dA']),
      n('dA', 4, 6, 'dest', [], 'amber'),
      n('s2src', 0, 4, 'source', ['j3'], undefined, 'SOUTH'),
      n('j3', 1, 4, 'switch', ['n3', 'e3']),
      n('n3', 1, 3, 'line', ['h3']),
      n('h3', 2, 3, 'line', ['s2']),
      n('e3', 2, 4, 'line', ['v4']),
      n('h4', 4, 3, 'line', ['j5']),
      n('j5', 5, 3, 'switch', ['n5', 'e5']),
      n('n5', 5, 2, 'line', ['dG']),
      n('dG', 5, 1, 'dest', [], 'green'),
      n('e5', 6, 3, 'line', ['dP']),
      n('dP', 6, 4, 'dest', [], 'purple'),
    ],
  },
];

export const HANDCRAFTED_COUNT = TEMPLATES.length;

export function makeLevel(levelNumber: number): LevelDef {
  if (levelNumber <= TEMPLATES.length) {
    return TEMPLATES[levelNumber - 1];
  }
  const overtime = levelNumber - TEMPLATES.length;
  const base = TEMPLATES[(overtime - 1) % TEMPLATES.length];
  return {
    ...base,
    name: `OVERTIME ${String(levelNumber).padStart(2, '0')}`,
    subtitle: `Express service · ${base.name.toLowerCase()} layout`,
    quota: Math.min(24, base.quota + overtime * 2),
    speed: Math.min(2.85, base.speed + overtime * 0.08),
    spawnInterval: Math.max(1.45, base.spawnInterval - overtime * 0.07),
    prep: 1.8,
  };
}

/** Returns the only legal outgoing node for a train entering `node` from `fromId`. */
export function crossExit(node: TrackNode, fromId: string, byId: Map<string, TrackNode>): string | null {
  const prev = byId.get(fromId);
  if (!prev) return null;
  const dx = node.gx - prev.gx;
  const dy = node.gy - prev.gy;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const tx = node.gx + dx;
  const ty = node.gy + dy;
  for (const candidate of node.out) {
    const c = byId.get(candidate);
    if (c && c.gx === tx && c.gy === ty) return candidate;
  }
  return null;
}

/** All possible next nodes for reachability analysis. */
export function possibleNext(node: TrackNode, fromId: string | null, byId: Map<string, TrackNode>): string[] {
  if (node.type === 'cross' && fromId) {
    const exit = crossExit(node, fromId, byId);
    return exit ? [exit] : [];
  }
  return node.out;
}

export function validateLevel(level: LevelDef): void {
  const byId = new Map(level.nodes.map((node) => [node.id, node]));
  const occupied = new Map<string, string>();
  for (const node of level.nodes) {
    const key = `${node.gx},${node.gy}`;
    if (occupied.has(key)) console.warn(`[${level.name}] overlapping node at ${key}: ${occupied.get(key)} & ${node.id}`);
    occupied.set(key, node.id);
    for (const target of node.out) {
      const t = byId.get(target);
      if (!t) {
        console.warn(`[${level.name}] missing target ${target} from ${node.id}`);
      } else if (Math.abs(t.gx - node.gx) + Math.abs(t.gy - node.gy) !== 1) {
        console.warn(`[${level.name}] non-adjacent track ${node.id} -> ${target}`);
      }
    }
  }
}

TEMPLATES.forEach(validateLevel);
