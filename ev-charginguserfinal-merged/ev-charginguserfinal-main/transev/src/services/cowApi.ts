// src/services/cowApi.ts
//
// Charger on Wheels data layer.
//
// The CoW endpoints are not published yet, so this module keeps Service Jobs,
// saved places and per-vehicle specs in localStorage (scoped to the signed-in
// customer) and simulates the driver lifecycle. Vehicles, wallet and auth are NOT
// mocked: those use the real TransEV services (customerApi / session).
//
// When the swagger is available, replace the bodies below with calls through
// `authedRequest(USER_APP_ROOT, ...)` from ./http:
//   createJob / cancelJob / rateJob / jobs list+detail -> Service Job endpoints
//   addAddress / removeAddress                          -> saved address endpoints
//   tick() simulation                                   -> realtime channel (SSE)
// Components only use the exports here, so they should not need to change.

import { useSyncExternalStore } from 'react';
import { getUserId } from './session';
import { CowAddress, CowEv, CowJob, CowPref, CowVehicleSpec } from '../types/cow';
import { buildQuote, priceItems } from './cowPricing';
import { TERMINAL } from './cowCatalog';

type Store = {
  addresses: CowAddress[];
  jobs: CowJob[];
  specs: Record<string, CowVehicleSpec>;
};

const empty = (): Store => ({ addresses: [], jobs: [], specs: {} });
const storageKey = (uid: string) => `cow.v1.${uid}`;
const now = () => new Date().toISOString();
const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 8).toUpperCase();

let loadedFor: string | null = null;
let store: Store = empty();
const listeners = new Set<() => void>();
let timer: number | undefined;

function ensure(): Store {
  const owner = getUserId() || 'anon';
  if (loadedFor !== owner) {
    loadedFor = owner;
    try {
      const raw = localStorage.getItem(storageKey(owner));
      store = raw ? { ...empty(), ...(JSON.parse(raw) as Partial<Store>) } : empty();
    } catch {
      store = empty();
    }
  }
  return store;
}

function commit(next: Store) {
  store = next;
  try {
    localStorage.setItem(storageKey(loadedFor || 'anon'), JSON.stringify(next));
  } catch {
    /* storage full or unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

// ---------------------------------------------------------------------------
// DEMO driver simulation (replace with realtime events from the backend)
// ---------------------------------------------------------------------------
const DRIVER = { name: 'Rahul S.', rating: 4.8 };
const UNIT = { vehicle: 'CoW-07, Tata Ace EV', charger: '30 kW DC, CCS2' };
const NEXT: Partial<Record<CowJob['stage'], CowJob['stage']>> = {
  requested: 'assigned',
  assigned: 'travelling',
  travelling: 'arrived',
  arrived: 'preparing',
  preparing: 'charging',
  wrapup: 'completed',
};
const WAIT: Partial<Record<CowJob['stage'], number>> = {
  requested: 2,
  assigned: 2,
  travelling: 4,
  arrived: 2,
  preparing: 2,
  wrapup: 2,
};

function advance(j: CowJob): CowJob {
  if (TERMINAL.includes(j.stage)) return j;
  if (j.when && new Date(j.when) > new Date()) return j; // scheduled jobs wait for their slot
  const n: CowJob = { ...j, ticks: j.ticks + 1 };

  if (j.stage === 'charging' && j.live) {
    const soc = Math.min(j.quote.plan.targetSoc, j.live.soc + 3);
    const kwh = +(((soc - j.quote.plan.startSoc) / 100) * j.ev.battery).toFixed(1);
    n.live = { soc, kw: 7 + Math.round(Math.random() * 6), kwh };
    n.sessions = j.sessions.map((s, i) => (i === j.sessions.length - 1 ? { ...s, kwh } : s));
    if (soc >= j.quote.plan.targetSoc) return { ...n, stage: 'wrapup', ticks: 0 };
    return n;
  }

  if (j.stage === 'travelling') n.eta = Math.max(1, (j.eta ?? 12) - 3);

  const wait = WAIT[j.stage];
  const next = NEXT[j.stage];
  if (wait !== undefined && next && n.ticks >= wait) {
    n.stage = next;
    n.ticks = 0;
    if (next === 'assigned') {
      n.driver = DRIVER;
      n.unit = UNIT;
      n.eta = 12;
    }
    if (next === 'charging') {
      n.live = { soc: j.quote.plan.startSoc, kw: 0, kwh: 0 };
      n.sessions = [{ id: uid('S-'), startedAt: now(), kwh: 0 }];
    }
    if (next === 'completed') {
      const kwh = n.sessions.reduce((a, s) => a + s.kwh, 0);
      n.final = priceItems(kwh, j.pref); // final price uses actual charging facts
      n.completedAt = now();
    }
  }
  return n;
}

function tick() {
  const s = ensure();
  if (!s.jobs.some((j) => !TERMINAL.includes(j.stage))) return;
  commit({ ...s, jobs: s.jobs.map(advance) });
}

// ---------------------------------------------------------------------------
// Subscription (used by the React hooks below)
// ---------------------------------------------------------------------------
function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (timer === undefined) timer = window.setInterval(tick, 3000);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Live view of Charger on Wheels data for the signed-in customer. */
export function useCowStore(): Store {
  return useSyncExternalStore(subscribe, ensure);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
export function addAddress(a: Omit<CowAddress, 'id'>): CowAddress {
  const s = ensure();
  const created = { ...a, id: uid('ad') };
  commit({ ...s, addresses: [...s.addresses, created] });
  return created;
}

export function removeAddress(id: string) {
  const s = ensure();
  commit({ ...s, addresses: s.addresses.filter((a) => a.id !== id) });
}

export function setVehicleSpec(vehicleId: string, spec: CowVehicleSpec) {
  const s = ensure();
  commit({ ...s, specs: { ...s.specs, [vehicleId]: spec } });
}

/** ev and address are copied into the job so later edits never rewrite history. */
export function createJob(input: { ev: CowEv; address: CowAddress; when: string | null; pref: CowPref }): string {
  const s = ensure();
  const id = uid('J-');
  const job: CowJob = {
    id,
    createdAt: now(),
    when: input.when,
    ev: { ...input.ev },
    address: { ...input.address },
    pref: { ...input.pref },
    quote: buildQuote(input.ev, input.pref),
    stage: 'requested',
    sessions: [],
    ticks: 0,
  };
  commit({ ...s, jobs: [job, ...s.jobs] });
  return id;
}

export function cancelJob(id: string) {
  const s = ensure();
  commit({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, stage: 'cancelled' } : j)) });
}

export function rateJob(id: string, rating: number) {
  const s = ensure();
  commit({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, rating } : j)) });
}
