export type LineKey = 'red' | 'blue' | 'green' | 'amber' | 'purple' | 'teal';

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'diamond' | 'star' | 'hexagon';

export interface LineInfo {
  key: LineKey;
  name: string;
  station: string;
  color: string;
  dark: string;
  shape: ShapeKind;
  code: string;
}

export const LINES: Record<LineKey, LineInfo> = {
  red: { key: 'red', name: 'Crimson', station: 'CIVIC', color: '#E84A3C', dark: '#A82C22', shape: 'circle', code: 'A' },
  blue: { key: 'blue', name: 'Harbor', station: 'HARBOR', color: '#2563EB', dark: '#1742A3', shape: 'square', code: 'B' },
  green: { key: 'green', name: 'Garden', station: 'GARDEN', color: '#18A05A', dark: '#0E6B3B', shape: 'triangle', code: 'C' },
  amber: { key: 'amber', name: 'Sunset', station: 'FOUNDRY', color: '#F59E0B', dark: '#B56E05', shape: 'diamond', code: 'D' },
  purple: { key: 'purple', name: 'Violet', station: 'MUSEUM', color: '#8B5CF6', dark: '#5E34B8', shape: 'star', code: 'E' },
  teal: { key: 'teal', name: 'Canal', station: 'CANAL', color: '#0D9488', dark: '#076459', shape: 'hexagon', code: 'F' },
};

export const LINE_ORDER: LineKey[] = ['red', 'blue', 'green', 'amber', 'purple', 'teal'];

export type NodeType = 'source' | 'dest' | 'switch' | 'cross' | 'merge' | 'line';

export interface TrackNode {
  id: string;
  gx: number;
  gy: number;
  type: NodeType;
  out: string[];
  line?: LineKey;
  label?: string;
}

export interface LevelDef {
  name: string;
  subtitle: string;
  nodes: TrackNode[];
  quota: number;
  speed: number;
  spawnInterval: number;
  prep: number;
}

export interface Train {
  id: number;
  line: LineKey;
  fromId: string;
  toId: string;
  t: number;
  speed: number;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  text?: string;
}

export interface SourceState {
  id: string;
  nextLine: LineKey | null;
  timer: number;
  interval: number;
  streak: number;
}

export interface GameState {
  level: LevelDef;
  levelNumber: number;
  switches: Record<string, number>;
  trains: Train[];
  particles: Particle[];
  sources: SourceState[];
  delivered: number;
  quota: number;
  score: number;
  combo: number;
  strikes: number;
  prepLeft: number;
  elapsed: number;
  nextTrainId: number;
  nextParticleId: number;
  flash: { color: string; text: string; life: number } | null;
  lastEvent: { type: 'deliver' | 'error'; id: number } | null;
}

export type Phase = 'title' | 'ready' | 'playing' | 'paused' | 'levelclear' | 'gameover';
