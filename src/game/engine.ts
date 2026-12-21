import { crossExit, makeLevel, possibleNext } from './levels';
import { trackPoint } from './iso';
import { GameState, LevelDef, LineKey, Particle, SourceState, Train, TrackNode } from './types';

export type GameEvent =
  | { type: 'deliver'; line: LineKey; points: number }
  | { type: 'error'; reason: string }
  | { type: 'spawn' }
  | { type: 'switch' }
  | { type: 'levelclear' }
  | { type: 'gameover' };

export function indexNodes(level: LevelDef): Map<string, TrackNode> {
  return new Map(level.nodes.map((node) => [node.id, node]));
}

export function sortSwitches(level: LevelDef): TrackNode[] {
  return level.nodes
    .filter((node) => node.type === 'switch')
    .sort((a, b) => {
      const pa = trackPoint(a.gx, a.gy);
      const pb = trackPoint(b.gx, b.gy);
      return pa.y - pb.y || pa.x - pb.x;
    });
}

export function reachableLines(sourceId: string, level: LevelDef): LineKey[] {
  const byId = indexNodes(level);
  const start = byId.get(sourceId);
  if (!start) return [];
  const found = new Set<LineKey>();
  const seen = new Set<string>();
  const queue: Array<{ id: string; from: string | null }> = [{ id: sourceId, from: null }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const key = `${cur.id}|${cur.from ?? '-'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const node = byId.get(cur.id);
    if (!node) continue;
    if (node.type === 'dest' && node.line) found.add(node.line);
    for (const next of possibleNext(node, cur.from, byId)) {
      queue.push({ id: next, from: node.id });
    }
  }
  return Array.from(found);
}

export function reachableMap(level: LevelDef): Record<string, LineKey[]> {
  const result: Record<string, LineKey[]> = {};
  for (const node of level.nodes) {
    if (node.type === 'source') result[node.id] = reachableLines(node.id, level);
  }
  return result;
}

function chooseLine(available: LineKey[], previous: LineKey | undefined, streak: number): LineKey {
  if (available.length === 0) return 'red';
  let pool = available;
  if (streak >= 2 && pool.length > 1) {
    pool = pool.filter((line) => line !== previous);
  }
  if (pool.length > 1 && previous && Math.random() < 0.6) {
    const different = pool.filter((line) => line !== previous);
    if (different.length > 0) pool = different;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createGame(levelNumber: number): GameState {
  const level = makeLevel(levelNumber);
  const reach = reachableMap(level);
  const sourceNodes = level.nodes.filter((node) => node.type === 'source');
  const sources: SourceState[] = sourceNodes.map((node, index) => {
    const available = reach[node.id] ?? ['red'];
    const line = chooseLine(available, undefined, 0);
    return {
      id: node.id,
      nextLine: line,
      timer: 0.55 + index * (level.spawnInterval * 0.48),
      interval: level.spawnInterval,
      streak: 0,
    };
  });
  const switches: Record<string, number> = {};
  for (const node of sortSwitches(level)) switches[node.id] = 0;
  return {
    level,
    levelNumber,
    switches,
    trains: [],
    particles: [],
    sources,
    delivered: 0,
    quota: level.quota,
    score: 0,
    combo: 0,
    strikes: 0,
    prepLeft: level.prep,
    elapsed: 0,
    nextTrainId: 1,
    nextParticleId: 1,
    flash: null,
    lastEvent: null,
  };
}

export function toggleSwitch(state: GameState, switchId: string): boolean {
  if (!(switchId in state.switches)) return false;
  state.switches[switchId] = state.switches[switchId] === 0 ? 1 : 0;
  return true;
}

function burst(state: GameState, x: number, y: number, color: string, text?: string) {
  const count = text ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 45 + Math.random() * 85;
    state.particles.push({
      id: state.nextParticleId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 55,
      life: 0.7 + Math.random() * 0.35,
      maxLife: 1.05,
      color,
    });
  }
  if (text) {
    state.particles.push({
      id: state.nextParticleId++,
      x,
      y: y - 18,
      vx: 0,
      vy: -42,
      life: 1.0,
      maxLife: 1.0,
      color,
      text,
    });
  }
}

export function tick(state: GameState, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  const byId = indexNodes(state.level);
  const reach = reachableMap(state.level);

  if (state.prepLeft > 0) {
    state.prepLeft = Math.max(0, state.prepLeft - dt);
    updateParticles(state, dt);
    if (state.flash) state.flash.life -= dt;
    return events;
  }

  state.elapsed += dt;

  // Update spawn queues
  for (const source of state.sources) {
    source.timer -= dt;
    if (source.timer <= 0) {
      const node = byId.get(source.id);
      const exit = node?.out[0];
      if (!exit || state.trains.length >= 8) {
        source.timer = 0.25;
        continue;
      }
      const blocked = state.trains.some((train) => train.fromId === source.id && train.toId === exit && train.t < 0.34);
      if (blocked) {
        source.timer = 0.16;
        continue;
      }
      const line = source.nextLine ?? 'red';
      state.trains.push({
        id: state.nextTrainId++,
        line,
        fromId: source.id,
        toId: exit,
        t: 0,
        speed: state.level.speed,
      });
      events.push({ type: 'spawn' });
      const available = reach[source.id] ?? ['red'];
      const nextLine = chooseLine(available, line, source.streak);
      source.streak = nextLine === line ? source.streak + 1 : 0;
      source.nextLine = nextLine;
      source.timer = source.interval * (0.88 + Math.random() * 0.24);
    }
  }

  // Move trains
  const survivors: Train[] = [];
  for (const train of state.trains) {
    train.t += train.speed * dt;
    let alive = true;
    let guard = 0;
    while (train.t >= 1 && alive && guard++ < 6) {
      const node = byId.get(train.toId);
      if (!node) {
        fail(state, train, byId, 'TRACK ENDS', events);
        alive = false;
        break;
      }
      const p = trackPoint(node.gx, node.gy);
      if (node.type === 'dest') {
        if (node.line === train.line) {
          state.combo += 1;
          const mult = Math.min(5, 1 + Math.floor(state.combo / 3));
          const points = 100 * mult;
          state.score += points;
          state.delivered += 1;
          burst(state, p.x, p.y - 8, '#18A05A', `+${points}${mult > 1 ? ` ×${mult}` : ''}`);
          state.flash = { color: '#18A05A', text: `${node.label ?? ''} · +${points}${mult > 1 ? ` (×${mult})` : ''}`, life: 1.05 };
          events.push({ type: 'deliver', line: train.line, points });
        } else {
          state.strikes += 1;
          state.combo = 0;
          burst(state, p.x, p.y - 8, '#E84A3C', 'WRONG LINE');
          state.flash = { color: '#E84A3C', text: `WRONG STATION · ${node.label ?? 'TERMINUS'}`, life: 1.35 };
          events.push({ type: 'error', reason: 'wrong' });
        }
        alive = false;
        break;
      }
      let nextId: string | null = null;
      if (node.type === 'switch') {
        nextId = node.out[state.switches[node.id] ?? 0] ?? null;
      } else if (node.type === 'cross') {
        nextId = crossExit(node, train.fromId, byId);
      } else {
        nextId = node.out[0] ?? null;
      }
      if (!nextId || !byId.has(nextId)) {
        fail(state, train, byId, 'SIGNAL FAILURE', events);
        alive = false;
        break;
      }
      train.fromId = node.id;
      train.toId = nextId;
      train.t -= 1;
    }
    if (alive) survivors.push(train);
  }
  state.trains = survivors;

  updateParticles(state, dt);
  if (state.flash) {
    state.flash.life -= dt;
    if (state.flash.life <= 0) state.flash = null;
  }

  if (state.strikes >= 3) {
    events.push({ type: 'gameover' });
  } else if (state.delivered >= state.quota) {
    events.push({ type: 'levelclear' });
  }
  return events;
}

function fail(state: GameState, train: Train, byId: Map<string, TrackNode>, reason: string, events: GameEvent[]) {
  const node = byId.get(train.toId);
  const pos = node ? trackPoint(node.gx, node.gy) : trackPoint(0, 0);
  state.strikes += 1;
  state.combo = 0;
  burst(state, pos.x, pos.y - 8, '#E84A3C', reason);
  state.flash = { color: '#E84A3C', text: `${reason} · SIGNAL LOST`, life: 1.35 };
  events.push({ type: 'error', reason: 'derail' });
}

function updateParticles(state: GameState, dt: number) {
  const kept: Particle[] = [];
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 110 * dt;
    if (p.life > 0) kept.push(p);
  }
  state.particles = kept;
}
