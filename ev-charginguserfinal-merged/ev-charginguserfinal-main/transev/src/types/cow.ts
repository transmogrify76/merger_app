// src/types/cow.ts
//
// Charger on Wheels (CoW) types. A Service Job is the customer-facing record of
// "a driver brings a mobile charger to my EV"; the physical charging is a
// separate linked session (CowSession), per the CoW proposal section 6.1.

export type CowStage =
  | 'requested'
  | 'assigned'
  | 'travelling'
  | 'arrived'
  | 'preparing'
  | 'charging'
  | 'wrapup'
  | 'completed'
  | 'cancelled'
  | 'noshow'
  | 'failed';

export type CowEv = {
  id?: string; // TransEV vehicle id when it came from My Vehicles
  name: string;
  plate?: string;
  battery: number; // kWh
  connector: string;
};

export type CowAddress = {
  id: string;
  label?: string;
  line: string;
  city: string;
  pin?: string;
  notes?: string;
};

export type CowChargeMode = 'soc' | 'kwh' | 'fast';

export type CowPref = {
  mode: CowChargeMode;
  startSoc: number;
  targetSoc: number;
  targetKwh: number;
};

export type CowPriceItem = { label: string; amount: number };

export type CowPrice = {
  items: CowPriceItem[];
  subtotal: number;
  gst: number;
  total: number;
};

export type CowPlan = { startSoc: number; targetSoc: number; kwh: number };

export type CowQuote = CowPrice & { plan: CowPlan };

export type CowSession = { id: string; startedAt: string; kwh: number };

export type CowJob = {
  id: string;
  createdAt: string;
  when: string | null; // ISO time for scheduled jobs, null for ASAP
  // ev / address / quote are snapshots so later edits never rewrite history
  ev: CowEv;
  address: CowAddress;
  pref: CowPref;
  quote: CowQuote;
  stage: CowStage;
  sessions: CowSession[];
  ticks: number;
  driver?: { name: string; rating: number };
  unit?: { vehicle: string; charger: string };
  eta?: number;
  live?: { soc: number; kw: number; kwh: number };
  final?: CowPrice;
  completedAt?: string;
  rating?: number;
};

export type CowVehicleSpec = { battery: number; connector: string };
