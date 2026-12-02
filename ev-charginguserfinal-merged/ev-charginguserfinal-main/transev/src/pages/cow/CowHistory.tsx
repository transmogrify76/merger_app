// src/pages/cow/CowHistory.tsx
// All Charger on Wheels services with their linked charging sessions.

import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { FaReceipt } from 'react-icons/fa';
import { useCowStore } from '../../services/cowApi';
import { inr } from '../../services/cowPricing';
import { CowHeader, StageBadge, cx, fmtDate, primaryBtn, useRequireAuth } from '../../components/cow/CowUi';

const FILTERS: Array<[string, string]> = [['all', 'All'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];

const CowHistory: React.FC = () => {
  useRequireAuth();
  const history = useHistory();
  const { jobs } = useCowStore();
  const [f, setF] = useState('all');
  const list = jobs.filter((j) => f === 'all' || j.stage === f);

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-brand-50 via-white to-white pb-10">
      <CowHeader title="CoW services" subtitle="Your Charger on Wheels history" />
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <div className="mb-4 flex gap-2">
          {FILTERS.map(([k, l]) => (
            <button key={k} onClick={() => setF(k)} className={cx('btn-press rounded-full px-4 py-2 text-sm font-semibold transition', f === k ? 'bg-ink-900 text-white' : 'bg-white text-ink-500 shadow-soft')}>{l}</button>
          ))}
        </div>
        {list.length === 0 ? (
          <div className="rounded-2.5xl border border-dashed border-ink-200 bg-white/70 p-8 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><FaReceipt /></span>
            <p className="mt-3 text-lg font-bold text-ink-900">Nothing here yet</p>
            <p className="mt-1 text-sm text-ink-400">Services and their charging sessions will be listed here.</p>
            <button className={cx(primaryBtn, 'mt-4 !w-auto px-6')} onClick={() => history.push('/cow/request')}>Request charging</button>
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((j) => {
              const kwh = +j.sessions.reduce((a, s) => a + s.kwh, 0).toFixed(1);
              return (
                <li key={j.id}>
                  <button onClick={() => history.push(`/cow/job/${j.id}`)} className="btn-press card-interactive grid w-full grid-cols-[1fr_auto] gap-2 rounded-2.5xl border border-ink-100/50 bg-white px-4 py-4 text-left shadow-soft">
                    <span className="min-w-0">
                      <span className="block font-bold text-ink-900">{j.ev.name}</span>
                      <span className="block truncate text-sm text-ink-400">{j.address.label || j.address.line}, {fmtDate(j.createdAt)}</span>
                      {kwh > 0 && <span className="mt-1 block text-xs font-semibold text-brand-700">{kwh} kWh in {j.sessions.length} session{j.sessions.length > 1 ? 's' : ''}</span>}
                    </span>
                    <span className="text-right">
                      <StageBadge stage={j.stage} />
                      <span className="mt-1.5 block font-bold text-ink-900">{j.final ? inr(j.final.total) : ''}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default CowHistory;
