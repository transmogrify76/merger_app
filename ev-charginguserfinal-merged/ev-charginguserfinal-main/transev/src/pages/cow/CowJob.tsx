// src/pages/cow/CowJob.tsx
// Service Job tracking: status, live charging, driver, progress, details, invoice, rating.

import React, { useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import { FaArrowLeft, FaCar, FaCheck, FaMapMarkerAlt, FaBolt, FaStar } from 'react-icons/fa';
import { cancelJob, rateJob, useCowStore } from '../../services/cowApi';
import { STAGES, TERMINAL, stageIndex, stageLabel } from '../../services/cowCatalog';
import { inr } from '../../services/cowPricing';
import { Card, RouteViz, SocRing, cx, fmtDate, ghostBtn, useRequireAuth } from '../../components/cow/CowUi';
import { CowJob as Job } from '../../types/cow';

const Rate: React.FC<{ job: Job }> = ({ job }) => {
  const [hover, setHover] = useState(0);
  if (job.rating) return <p className="text-sm font-medium text-ink-700">You rated this service {job.rating} out of 5. Thank you!</p>;
  return (
    <div>
      <p className="mb-2 font-bold text-ink-900">How was this service?</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n} aria-label={`${n} stars`} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => rateJob(job.id, n)}
            className={cx('btn-press text-4xl leading-none transition', n <= hover ? 'text-amber-400' : 'text-ink-100')}
          >
            <FaStar />
          </button>
        ))}
      </div>
    </div>
  );
};

const CowJob: React.FC = () => {
  useRequireAuth();
  const history = useHistory();
  const { id } = useParams<{ id: string }>();
  const { jobs } = useCowStore();
  const j = jobs.find((x) => x.id === id);

  if (!j) {
    return (
      <div className="min-h-[100dvh] grid place-items-center bg-brand-50/40 px-6 text-center">
        <div>
          <p className="text-lg font-bold text-ink-900">Service not found</p>
          <button onClick={() => history.push('/cow/history')} className="mt-2 font-semibold text-brand-700">Go to history</button>
        </div>
      </div>
    );
  }

  const idx = stageIndex(j.stage);
  const failed = j.stage === 'cancelled' || j.stage === 'noshow' || j.stage === 'failed';
  const scheduled = !!j.when && new Date(j.when) > new Date() && j.stage === 'requested';
  const canCancel = ['requested', 'assigned', 'travelling'].includes(j.stage);
  const price = j.final ?? j.quote;
  const headline = scheduled ? `Scheduled for ${fmtDate(j.when as string)}` : j.stage === 'travelling' ? `Arriving in about ${j.eta} min` : stageLabel(j.stage);
  const sub = scheduled ? 'A driver is assigned shortly before this time' : STAGES.find((s) => s.key === j.stage)?.hint;

  return (
    <div className="min-h-[100dvh] bg-brand-50/40 pb-10">
      <section className="relative overflow-hidden rounded-b-[2.25rem] bg-gradient-to-br from-ink-900 via-ink-800 to-brand-800 px-5 pb-16 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-center text-white">
        <div className="absolute -left-12 -top-12 h-52 w-52 rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center justify-between text-left">
            <button onClick={() => history.push('/cow')} aria-label="Back" className="btn-press grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 transition"><FaArrowLeft /></button>
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">Service {j.id}</span>
          </div>
          <h1 className="mt-5 text-2xl font-bold">{headline}</h1>
          <p className="mt-1 text-sm text-white/70">{sub}</p>
          {j.live ? (
            <SocRing soc={j.live.soc} target={j.quote.plan.targetSoc} />
          ) : j.stage === 'completed' ? (
            <span className="mx-auto mt-5 grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-300 text-3xl text-ink-900 shadow-glow"><FaCheck /></span>
          ) : failed ? (
            <span className="mx-auto mt-5 block h-4" />
          ) : (
            <RouteViz />
          )}
        </div>
      </section>

      <div className="relative -mt-8 mx-auto max-w-2xl space-y-4 px-4">
        {j.live && (
          <div className="grid grid-cols-2 gap-3">
            <Card className="!p-4"><p className="text-xs text-ink-400">Power</p><p className="text-2xl font-bold text-ink-900">{j.stage === 'charging' ? j.live.kw : 0}<span className="ml-1 text-sm font-medium text-ink-400">kW</span></p></Card>
            <Card className="!p-4"><p className="text-xs text-ink-400">Energy added</p><p className="text-2xl font-bold text-ink-900">{j.live.kwh}<span className="ml-1 text-sm font-medium text-ink-400">kWh</span></p></Card>
          </div>
        )}

        {j.driver && (
          <Card className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-600 text-xl font-bold text-white">{j.driver.name[0]}</span>
            <div className="flex-1">
              <p className="font-bold text-ink-900">{j.driver.name}</p>
              <p className="flex items-center gap-1 text-sm text-ink-400"><FaStar className="text-amber-400" />{j.driver.rating} driver rating</p>
              {j.unit && <p className="text-xs text-ink-300">{j.unit.vehicle}, {j.unit.charger}</p>}
            </div>
          </Card>
        )}

        {!failed && (
          <Card>
            <h2 className="text-lg font-bold text-ink-900">Progress</h2>
            <ol className="mt-4">
              {STAGES.map((s, i) => {
                const done = i < idx || j.stage === 'completed';
                const cur = i === idx && j.stage !== 'completed';
                return (
                  <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < STAGES.length - 1 && <span className={cx('absolute left-[9px] top-5 h-full w-0.5', done ? 'bg-brand-500' : 'bg-ink-100')} />}
                    <span className={cx('relative mt-0.5 grid h-5 w-5 flex-shrink-0 place-items-center rounded-full border-2 text-[9px]', done ? 'border-brand-500 bg-brand-500 text-white' : cur ? 'border-brand-500 bg-white' : 'border-ink-100 bg-white')}>
                      {done && <FaCheck />}{cur && <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />}
                    </span>
                    <span className={cx('text-sm', done || cur ? 'font-semibold text-ink-900' : 'text-ink-300')}>
                      {s.label}{cur && <span className="block font-normal text-ink-400">{s.hint}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        )}

        <Card>
          <h2 className="text-lg font-bold text-ink-900">Details</h2>
          <dl className="mt-3 space-y-3 text-sm text-ink-700">
            <div className="flex gap-3"><FaMapMarkerAlt className="mt-0.5 flex-shrink-0 text-brand-600" /><dd>{j.address.line}, {j.address.city}{j.address.pin ? ' ' + j.address.pin : ''}{j.address.notes && <span className="block text-ink-400">{j.address.notes}</span>}</dd></div>
            <div className="flex gap-3"><FaCar className="mt-0.5 flex-shrink-0 text-brand-600" /><dd>{j.ev.name}{j.ev.plate ? `, ${j.ev.plate}` : ''}, {j.ev.battery} kWh, {j.ev.connector}</dd></div>
            {j.sessions.length > 0 && <div className="flex gap-3"><FaBolt className="mt-0.5 flex-shrink-0 text-brand-600" /><dd>{j.sessions.map((s) => `${s.id}: ${s.kwh} kWh`).join(', ')}</dd></div>}
          </dl>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-ink-900">{j.final ? 'Invoice' : 'Estimated price'}</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {price.items.map((i) => (
              <div key={i.label} className="flex justify-between gap-4"><dt className="text-ink-400">{i.label}</dt><dd className="flex-shrink-0 font-medium">{inr(i.amount)}</dd></div>
            ))}
            <div className="flex justify-between"><dt className="text-ink-400">GST</dt><dd className="font-medium">{inr(price.gst)}</dd></div>
            <div className="flex justify-between border-t border-dashed border-ink-100 pt-3 text-lg font-bold text-ink-900"><dt>{j.final ? 'Total' : 'Estimated total'}</dt><dd>{inr(price.total)}</dd></div>
          </dl>
          {j.final && <button className={cx(ghostBtn, 'mt-4')} onClick={() => window.print()}>Print invoice</button>}
        </Card>

        {j.stage === 'completed' && <Card><Rate job={j} /></Card>}

        <div className="grid gap-3">
          {canCancel && (
            <button
              className="btn-press w-full rounded-2xl border border-red-200 bg-white py-3 font-semibold text-red-600 hover:bg-red-50 transition"
              onClick={() => window.confirm('Cancel this service?') && cancelJob(j.id)}
            >
              Cancel request
            </button>
          )}
          <button className={ghostBtn} onClick={() => history.push(`/help?job=${encodeURIComponent(j.id)}`)}>Get help with this service</button>
        </div>
      </div>
    </div>
  );
};

export default CowJob;
