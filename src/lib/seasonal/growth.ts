import { compose } from '../signal/composition.ts';
import type { SignalEvent } from '../signal/generator.ts';
import { stream } from '../signal/prng.ts';
import type { SignalState } from '../signal/store.ts';

/** A stable point on the authored scaffold where later growth can attach. */
export interface AttachmentSite {
  id: string;
  branchId: string;
  node: number;
  x: number;
  y: number;
  angle: number;
  width: number;
  depth: number;
}

export interface SeasonalShoot {
  id: string;
  siteId: string;
  born: number;
  length: number;
  angle: number;
  curvature: number;
  width: number;
  detailCount: number;
  budBorn?: number;
  bloomAt?: number;
}

export interface SiteSupport {
  siteId: string;
  reinforcement: number;
  lastBodyAt: number | null;
}

export interface WindEnvelope {
  id: string;
  born: number;
  lifetime: number;
  amplitude: number;
  phase: number;
}

export interface SeasonalGrowth {
  readonly seed: string;
  readonly compact: boolean;
  readonly cap: number;
  readonly sites: readonly AttachmentSite[];
  shoots: SeasonalShoot[];
  support: SiteSupport[];
  wind: WindEnvelope[];
  recurrence: Record<string, number>;
  events: number;
  maturity: number;
  lastBloomAt?: number;
  bloomCooldownUntil?: number;
}

export interface GrowthSnapshot {
  seed: string;
  compact: boolean;
  cap: number;
  sites: AttachmentSite[];
  shoots: SeasonalShoot[];
  support: SiteSupport[];
  wind: WindEnvelope[];
  recurrence: Record<string, number>;
  events: number;
  maturity: number;
  stats: {
    events: number;
    shoots: number;
    blooms: number;
    shootCap: number;
    flowerCap: number;
    maturity: number;
  };
  lastBloomAt?: number;
  bloomCooldownUntil?: number;
}

const MAX_RECURRENCES = 128;
const MAX_WIND_ENVELOPES = 12;
const MAX_SUPPORT = 1;
const MAX_SHOOT_WIDTH = 3.2;
const MIN_SHOOT_WIDTH = 0.45;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const finite = (value: number) => Number.isFinite(value);

function copySite(site: AttachmentSite): AttachmentSite {
  return {id: site.id, branchId: site.branchId, node: site.node, x: site.x, y: site.y, angle: site.angle, width: site.width, depth: site.depth};
}

function validateSites(sites: readonly AttachmentSite[]): AttachmentSite[] {
  const ids = new Set<string>();
  return sites.map(site => {
    if (!site.id || !site.branchId || ids.has(site.id) || !Number.isInteger(site.node) ||
      ![site.x, site.y, site.angle, site.width, site.depth].every(finite) || site.width <= 0 || site.depth < 0) {
      throw new TypeError(`Invalid seasonal attachment site: ${site.id || '(missing id)'}`);
    }
    ids.add(site.id);
    return copySite(site);
  }).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function createGrowth(seed: string, sites: readonly AttachmentSite[], compact = false): SeasonalGrowth {
  const stableSites = validateSites(sites);
  return {
    seed,
    compact,
    cap: compact ? 48 : 96,
    sites: stableSites,
    shoots: [],
    support: stableSites.map(site => ({siteId: site.id, reinforcement: 0, lastBodyAt: null})),
    wind: [],
    recurrence: {},
    events: 0,
    maturity: 0,
  };
}

function addressed(growth: SeasonalGrowth, event: SignalEvent, at: number, purpose: string): () => number {
  // Event identity and scheduled time isolate each choice from render cadence and other streams.
  return stream(growth.seed, 'canopy-growth', `${event.id}:${Math.round(at * 1000)}:${purpose}`);
}

function incrementRecurrence(growth: SeasonalGrowth, key: string): number {
  const next = (growth.recurrence[key] ?? 0) + 1;
  growth.recurrence[key] = next;
  if (Object.keys(growth.recurrence).length > MAX_RECURRENCES) {
    const oldest = Object.keys(growth.recurrence)[0];
    if (oldest !== key) delete growth.recurrence[oldest];
  }
  return next;
}

function chooseSite(growth: SeasonalGrowth, r: () => number, availableSites: readonly AttachmentSite[] = growth.sites): AttachmentSite | undefined {
  if (!availableSites.length) return undefined;
  const supports = new Map(growth.support.map(item => [item.siteId, item.reinforcement]));
  const weights = availableSites.map(site => 1 + (supports.get(site.id) ?? 0) * 2 + Math.min(1, site.width / 12) * 0.15);
  let needle = r() * weights.reduce((sum, value) => sum + value, 0);
  for (let index = 0; index < availableSites.length; index++) {
    needle -= weights[index];
    if (needle < 0) return availableSites[index];
  }
  return availableSites.at(-1);
}

function choosePulseSite(growth: SeasonalGrowth, event: SignalEvent, r: () => number, used: Set<string>): AttachmentSite | undefined {
  const available = growth.sites.filter(site => !used.has(site.id));
  if (event.plant && event.anchor && available.length) {
    // Signal pointer anchors are in a 1000x500 world; map them into scaffold units.
    const x = event.anchor.x / 1000 * 900, y = event.anchor.y / 500 * 1200;
    return available.reduce((nearest, site) => {
      const distance = Math.hypot(site.x - x, site.y - y);
      const nearestDistance = Math.hypot(nearest.x - x, nearest.y - y);
      return distance < nearestDistance || distance === nearestDistance && site.id < nearest.id ? site : nearest;
    });
  }
  return chooseSite(growth, r, available);
}

function reinforce(growth: SeasonalGrowth, event: SignalEvent, at: number, state: SignalState, recurrence: number) {
  const r = addressed(growth, event, at, 'body-site');
  const site = chooseSite(growth, r);
  if (!site) return;
  const support = growth.support.find(item => item.siteId === site.id)!;
  const gain = Math.min(0.09, 0.018 + clamp(state.memory, 0, 7) * 0.004 + event.velocity * 0.02);
  support.reinforcement = Math.min(MAX_SUPPORT, support.reinforcement + gain);
  support.lastBodyAt = at;
  if (recurrence >= 2) growth.maturity = Math.min(1, growth.maturity + gain * 0.35);
}

function growPulse(growth: SeasonalGrowth, event: SignalEvent, at: number, state: SignalState, recurrence: number) {
  if (!growth.sites.length || growth.shoots.length >= growth.cap || recurrence < 3 || recurrence % 3 !== 0) return;
  const growthLevel = Math.round(clamp(state.growth, 0, 4));
  const shootBudget = [1, 1, 2, 2, 3][growthLevel];
  const entropy = clamp(state.entropy, 0, 1), used = new Set<string>();
  for (let index = 0; index < shootBudget && growth.shoots.length < growth.cap; index++) {
    const r = addressed(growth, event, at, `pulse-shoot:${index}`);
    const site = choosePulseSite(growth, event, r, used);
    if (!site) break;
    used.add(site.id);
    const recentAtSite = growth.shoots.filter(shoot => shoot.siteId === site.id).at(-1)?.born ?? -Infinity;
    if (at - recentAtSite < 4.5) continue;

    const support = growth.support.find(item => item.siteId === site.id)!;
    const interval = event.interval ?? 0;
    const baseTurn = interval === 0 ? (index % 2 ? 1 : -1) * 0.3 : -Math.sign(interval) * (0.3 + Math.min(12, Math.abs(interval)) * 0.035);
    const angle = site.angle + baseTurn + (r() - 0.5) * entropy * 0.5;
    const baseLength = 10 + event.velocity * 9 + Math.min(1.5, event.duration) * 3 + support.reinforcement * 3;
    const length = clamp(baseLength + (r() - 0.5) * entropy * 4, 10, 29);
    const id = `shoot:${event.id}:${Math.round(at * 1000)}:${index}:${site.id}`;
    growth.shoots.push({
      id,
      siteId: site.id,
      born: at,
      length,
      angle,
      curvature: entropy === 0 ? 0 : (r() - 0.5) * entropy * 0.32,
      width: clamp(site.width * (0.09 + event.velocity * 0.035), MIN_SHOOT_WIDTH, MAX_SHOOT_WIDTH),
      detailCount: 0,
    });
    growth.maturity = Math.min(1, growth.maturity + 0.085 + event.velocity * 0.035);
  }
}

function addGrainDetail(growth: SeasonalGrowth, event: SignalEvent, at: number) {
  if (!growth.shoots.length) return;
  const eligible = growth.shoots.filter(shoot => shoot.born <= at && shoot.detailCount < 4);
  if (!eligible.length) return;
  const r = addressed(growth, event, at, 'grain-detail');
  const shoot = eligible[Math.floor(r() * eligible.length)];
  // Detail is attached to an existing shoot; the renderer supplies its position.
  shoot.detailCount = Math.min(4, shoot.detailCount + (event.sampleRole === 'accent' ? 2 : 1));
}

function bloom(growth: SeasonalGrowth, event: SignalEvent, at: number, state: SignalState, recurrence: number) {
  const flowerCap = growth.compact ? 2 : 3;
  const existing = growth.shoots.filter(shoot => shoot.bloomAt !== undefined).length;
  const tonic = compose(growth.seed).tonic % 12;
  // Keep the first seasonal bloom a slow milestone: 42 seconds of base maturity
  // plus a stable 78–138 second seed gate, before recurrence and shoot age apply.
  const seedGate = 78 + Math.floor(stream(growth.seed, 'canopy-growth', 'bloom-seed-gate')() * 61);
  const seedWait = 42 + seedGate;
  if (existing >= flowerCap || state.memory < 3 || event.layer !== 'body' || event.gesture || recurrence < 3 ||
    event.midi % 12 !== tonic || at < seedWait || growth.maturity < 0.25 || growth.shoots.length < 3) return;
  if (growth.bloomCooldownUntil !== undefined && at < growth.bloomCooldownUntil) return;

  const eligible = growth.shoots.filter(shoot => shoot.bloomAt === undefined && at - shoot.born > 8);
  if (!eligible.length) return;
  let target = eligible.find(shoot => shoot.budBorn !== undefined && at - shoot.budBorn >= 1.5);
  if (!target) {
    const r = addressed(growth, event, at, 'bud-site');
    const shoot = eligible.find(item => item.budBorn === undefined);
    if (shoot && recurrence >= 2 && r() < 0.75) shoot.budBorn = at;
    return;
  }
  target.bloomAt = at;
  growth.lastBloomAt = at;
  growth.bloomCooldownUntil = at + 50 + addressed(growth, event, at, 'bloom-cooldown')() * 25;
}

function addAir(growth: SeasonalGrowth, event: SignalEvent, at: number) {
  const r = addressed(growth, event, at, 'air-envelope');
  const gust = event.velocity >= 0.5;
  const lifetime = clamp(Math.max(8, event.duration * 4), 8, 24);
  growth.wind.push({
    id: `wind:${event.id}:${Math.round(at * 1000)}`,
    born: at,
    lifetime,
    amplitude: gust ? 0.55 : 0.35,
    phase: r() * Math.PI * 2,
  });
  growth.wind = growth.wind.filter(envelope => at - envelope.born < envelope.lifetime).slice(-MAX_WIND_ENVELOPES);
}

/** Feed one scheduled musical event. Frames and renderer calls must never call this. */
export function feedGrowth(growth: SeasonalGrowth, event: SignalEvent, at: number, state: SignalState): void {
  if (!finite(at) || event.id.startsWith('join:') || event.gesture === 'end') return;
  growth.events++;
  const recurrence = incrementRecurrence(growth, `${event.layer}:${event.midi}`);
  if (event.layer === 'air') { addAir(growth, event, at); return; }
  if (event.layer === 'body') {
    reinforce(growth, event, at, state, recurrence);
    bloom(growth, event, at, state, recurrence);
  } else if (event.layer === 'pulse') {
    growPulse(growth, event, at, state, recurrence);
  } else if (event.layer === 'grain') {
    addGrainDetail(growth, event, at);
  }
}

/** A bounded, transient shared wind value. Calling this never changes growth. */
export function windAt(growth: SeasonalGrowth, at: number): number {
  if (!finite(at)) return 0;
  let value = 0, limit = 0.35;
  for (const envelope of growth.wind) {
    const elapsed = at - envelope.born;
    if (elapsed < 0 || elapsed >= envelope.lifetime) continue;
    limit = Math.max(limit, envelope.amplitude);
    const decay = Math.exp(-3 * elapsed / envelope.lifetime);
    const attack = clamp(elapsed / 0.35, 0, 1);
    const tail = clamp((envelope.lifetime - elapsed) / 0.35, 0, 1);
    const fade = tail * tail * (3 - 2 * tail);
    value += Math.sin(envelope.phase + elapsed * Math.PI * 2 / Math.min(5, envelope.lifetime)) * envelope.amplitude * decay * attack * fade;
  }
  return clamp(value, -limit, limit);
}

/** Copy the deterministic visual state for render/export without exposing mutations. */
export function snapshotGrowth(growth: SeasonalGrowth): GrowthSnapshot {
  const blooms = growth.shoots.filter(shoot => shoot.bloomAt !== undefined).length;
  return {
    seed: growth.seed,
    compact: growth.compact,
    cap: growth.cap,
    sites: growth.sites.map(copySite),
    shoots: growth.shoots.map(shoot => ({...shoot})),
    support: growth.support.map(item => ({...item})),
    wind: growth.wind.map(item => ({...item})),
    recurrence: {...growth.recurrence},
    events: growth.events,
    maturity: growth.maturity,
    stats: {
      events: growth.events,
      shoots: growth.shoots.length,
      blooms,
      shootCap: growth.cap,
      flowerCap: growth.compact ? 2 : 3,
      maturity: growth.maturity,
    },
    ...(growth.lastBloomAt === undefined ? {} : {lastBloomAt: growth.lastBloomAt}),
    ...(growth.bloomCooldownUntil === undefined ? {} : {bloomCooldownUntil: growth.bloomCooldownUntil}),
  };
}
