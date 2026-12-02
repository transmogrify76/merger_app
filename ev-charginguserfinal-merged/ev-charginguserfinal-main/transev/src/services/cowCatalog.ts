// src/services/cowCatalog.ts
// Static reference data for Charger on Wheels: common Indian EV models, connector
// types and the Service Job lifecycle.

import { CowStage } from '../types/cow';

export type EvModel = { name: string; battery: number; connector: string };

// Battery sizes are approximate; the user can always override them.
export const EV_MODELS: EvModel[] = [
  { name: 'Tata Tiago EV', battery: 24, connector: 'CCS2' },
  { name: 'Tata Tigor EV', battery: 26, connector: 'CCS2' },
  { name: 'Tata Punch EV', battery: 35, connector: 'CCS2' },
  { name: 'Tata Nexon EV', battery: 40.5, connector: 'CCS2' },
  { name: 'Tata Curvv EV', battery: 45, connector: 'CCS2' },
  { name: 'MG Comet EV', battery: 17.3, connector: 'CCS2' },
  { name: 'MG ZS EV', battery: 50.3, connector: 'CCS2' },
  { name: 'Mahindra XUV400', battery: 39.4, connector: 'CCS2' },
  { name: 'Citroen eC3', battery: 29.2, connector: 'CCS2' },
  { name: 'BYD Atto 3', battery: 60.5, connector: 'CCS2' },
  { name: 'Hyundai Kona Electric', battery: 39.2, connector: 'CCS2' },
];

export const CONNECTORS = ['CCS2', 'Type 2', 'Bharat DC-001', 'CHAdeMO'];
export const PIN_RE = /^\d{6}$/;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const findModel = (name: string): EvModel | undefined =>
  EV_MODELS.find((m) => norm(m.name) === norm(name));

/** Best-effort match of a saved TransEV vehicle (make + model) to the catalogue. */
export function guessSpec(make?: string, model?: string): { battery: number; connector: string } | undefined {
  const full = norm(`${make ?? ''} ${model ?? ''}`);
  if (!full) return undefined;
  const hit = EV_MODELS.find((m) => {
    const n = norm(m.name);
    return n === full || full.includes(n) || n.includes(full);
  });
  return hit ? { battery: hit.battery, connector: hit.connector } : undefined;
}

export type StageDef = { key: CowStage; label: string; hint: string };

export const STAGES: StageDef[] = [
  { key: 'requested', label: 'Request received', hint: 'Finding a compatible driver and charger' },
  { key: 'assigned', label: 'Driver assigned', hint: 'Your driver is getting the mobile charger ready' },
  { key: 'travelling', label: 'On the way', hint: 'Heading to your location' },
  { key: 'arrived', label: 'Arrived', hint: 'Your driver is at the location' },
  { key: 'preparing', label: 'Preparing charger', hint: 'Connecting and checking the charger' },
  { key: 'charging', label: 'Charging', hint: 'Your EV is charging' },
  { key: 'wrapup', label: 'Wrapping up', hint: 'Finishing the session and disconnecting' },
  { key: 'completed', label: 'Completed', hint: 'Service finished. Invoice is ready' },
];

export const TERMINAL: CowStage[] = ['completed', 'cancelled', 'noshow', 'failed'];
export const isActiveStage = (s: CowStage) => !TERMINAL.includes(s);
export const stageIndex = (k: CowStage) => STAGES.findIndex((s) => s.key === k);
export const stageLabel = (k: CowStage): string =>
  STAGES.find((s) => s.key === k)?.label ??
  ({ cancelled: 'Cancelled', noshow: 'No-show', failed: 'Failed' } as Record<string, string>)[k] ??
  k;
