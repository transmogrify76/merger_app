// src/services/cowPricing.ts
// PLACEHOLDER rates only. The CoW proposal keeps prices, taxes and policies
// configurable, so replace buildQuote() with the CMS quote endpoint when available.

import { CowEv, CowPlan, CowPref, CowPrice, CowQuote } from '../types/cow';

export const RATES = { serviceFee: 199, perKwh: 18, fastSurcharge: 99, gst: 0.18 };

export const inr = (n: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);

export function energyPlan(ev: Pick<CowEv, 'battery'>, pref: CowPref): CowPlan {
  const start = Number(pref.startSoc);
  let target: number;
  if (pref.mode === 'soc') target = Number(pref.targetSoc);
  else if (pref.mode === 'kwh') target = start + (Number(pref.targetKwh) / ev.battery) * 100;
  else target = 80; // fastest suitable: stop where the charge curve is quickest
  target = Math.round(Math.max(start + 1, Math.min(100, target)));
  return { startSoc: start, targetSoc: target, kwh: +(((target - start) / 100) * ev.battery).toFixed(1) };
}

export function priceItems(kwh: number, pref: CowPref): CowPrice {
  const items = [
    { label: 'Mobile service fee', amount: RATES.serviceFee },
    {
      label: `Charging energy, ${kwh} kWh at ${inr(RATES.perKwh)}/kWh`,
      amount: Math.round(kwh * RATES.perKwh * 100) / 100,
    },
  ];
  if (pref.mode === 'fast') items.push({ label: 'Fastest-service priority', amount: RATES.fastSurcharge });
  const subtotal = items.reduce((a, i) => a + i.amount, 0);
  const gst = Math.round(subtotal * RATES.gst * 100) / 100;
  return { items, subtotal, gst, total: Math.round((subtotal + gst) * 100) / 100 };
}

export function buildQuote(ev: Pick<CowEv, 'battery'>, pref: CowPref): CowQuote {
  const plan = energyPlan(ev, pref);
  return { plan, ...priceItems(plan.kwh, pref) };
}
