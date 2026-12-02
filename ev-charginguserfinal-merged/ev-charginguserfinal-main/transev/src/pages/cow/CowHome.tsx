// src/pages/cow/CowHome.tsx
// Charger on Wheels hub: start a request, see the live service, recent services.

import React from 'react';
import { useHistory } from 'react-router-dom';
import { FaArrowLeft, FaBolt, FaMapMarkerAlt, FaTruck, FaChevronRight, FaReceipt } from 'react-icons/fa';
import { useCowStore } from '../../services/cowApi';
import { isActiveStage, STAGES } from '../../services/cowCatalog';
import { inr } from '../../services/cowPricing';
import { getUserName } from '../../services/session';
import { Card, StageBadge, Van, fmtDate, useRequireAuth } from '../../components/cow/CowUi';

const STEPS = [
  { icon: FaMapMarkerAlt, text: 'Share your parking spot' },
  { icon: FaTruck, text: 'Driver arrives with a charger' },
  { icon: FaBolt, text: 'Charge and go' },
];

const CowHome: React.FC = () => {
  useRequireAuth();
  const history = useHistory();
  const { jobs, addresses } = useCowStore();
  const live = jobs.find((j) => isActiveStage(j.stage));
  const recent = jobs.filter((j) => !isActiveStage(j.stage)).slice(0, 3);
  const name = getUserName() || '';

  return (
    <div className="min-h-[100dvh] bg-brand-50/40 pb-10">
      <section className="relative overflow-hidden rounded-b-[2.25rem] bg-gradient-to-br from-ink-900 via-ink-800 to-brand-800 px-5 pb-24 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-white">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/30 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <button
            onClick={() => history.push('/dashboard')}
            className="btn-press grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 transition"
            aria-label="Back to dashboard"
          >
            <FaArrowLeft />
          </button>
          <p className="mt-5 text-sm text-white/70">Charger on Wheels{name ? `, ${name.split(' ')[0]}` : ''}</p>
          <h1 className="mt-1 max-w-[15rem] text-3xl font-bold leading-tight">
            Out of charge? <span className="text-brand-300">We come to you.</span>
          </h1>
          <button
            onClick={() => history.push('/cow/request')}
            className="btn-press mt-6 inline-flex items-center gap-2 rounded-2xl bg-brand-500 px-6 py-3.5 font-bold text-white shadow-glow hover:bg-brand-400 transition"
          >
            <FaBolt /> Request charging
          </button>
          <Van className="absolute -right-3 bottom-[-1.5rem] w-36" />
        </div>
      </section>

      <div className="relative -mt-14 space-y-5 px-4 max-w-2xl mx-auto">
        {live && (
          <Card className="border-l-4 border-l-brand-500 animate-slide-up">
            <StageBadge stage={live.stage} />
            <p className="mt-2 text-lg font-bold text-ink-900">
              {live.ev.name} at {live.address.label || live.address.line}
            </p>
            <p className="text-sm text-ink-400">{STAGES.find((s) => s.key === live.stage)?.hint}</p>
            <button onClick={() => history.push(`/cow/job/${live.id}`)} className="btn-press mt-3 w-full rounded-2xl bg-ink-900 py-3 text-sm font-bold text-white">
              Track service
            </button>
          </Card>
        )}

        <div className="grid grid-cols-3 gap-3">
          {STEPS.map(({ icon: Icon, text }, i) => (
            <div key={text} className="rounded-2.5xl bg-ink-900 p-3.5 text-white">
              <span className="text-xs font-bold text-brand-300">0{i + 1}</span>
              <Icon className="mt-3 text-white/80" />
              <p className="mt-2 text-sm font-semibold leading-snug">{text}</p>
            </div>
          ))}
        </div>

        <button onClick={() => history.push('/cow/places')} className="btn-press card-interactive flex w-full items-center gap-3 rounded-2.5xl border border-ink-100/50 bg-white p-4 text-left shadow-soft">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><FaMapMarkerAlt /></span>
          <span className="flex-1">
            <span className="block font-semibold text-ink-900">Saved places</span>
            <span className="block text-sm text-ink-400">{addresses.length ? `${addresses.length} saved` : 'Save where you usually park'}</span>
          </span>
          <FaChevronRight className="text-ink-300" />
        </button>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink-900">Recent services</h2>
            {jobs.length > 0 && (
              <button onClick={() => history.push('/cow/history')} className="text-sm font-semibold text-brand-700">View all</button>
            )}
          </div>
          {recent.length === 0 ? (
            <p className="rounded-2.5xl border border-dashed border-ink-200 bg-white/70 p-5 text-center text-sm text-ink-400">
              <FaReceipt className="mx-auto mb-2 text-xl text-ink-300" />
              Finished services show up here with invoice and charging details.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {recent.map((j) => (
                <li key={j.id}>
                  <button onClick={() => history.push(`/cow/job/${j.id}`)} className="btn-press card-interactive flex w-full items-center justify-between rounded-2.5xl border border-ink-100/50 bg-white px-4 py-3.5 text-left shadow-soft">
                    <span>
                      <span className="font-semibold text-ink-900">{j.ev.name}</span>
                      <span className="block text-xs text-ink-400">{fmtDate(j.createdAt)}</span>
                    </span>
                    <span className="text-right">
                      <StageBadge stage={j.stage} />
                      {j.final && <span className="mt-1 block text-sm font-semibold text-ink-900">{inr(j.final.total)}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default CowHome;
