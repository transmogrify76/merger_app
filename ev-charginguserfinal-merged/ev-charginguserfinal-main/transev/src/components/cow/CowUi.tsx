// src/components/cow/CowUi.tsx
// Small shared pieces for the Charger on Wheels screens, built on the app's
// existing brand/ink Tailwind tokens so they match the rest of TransEV.

import React, { useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { isAuthenticated } from '../../services/session';
import { CowStage } from '../../types/cow';
import { stageLabel } from '../../services/cowCatalog';

export const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

export const inputCls =
  'block w-full px-4 py-2.5 border border-ink-100 rounded-xl bg-ink-50 focus:bg-white text-ink-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-transparent transition placeholder:text-ink-300';

export const primaryBtn =
  'btn-press w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3 rounded-2xl shadow-glow transition disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed';

export const ghostBtn =
  'btn-press w-full bg-white border border-ink-100 text-ink-700 font-semibold py-3 rounded-2xl shadow-soft hover:bg-ink-50 transition';

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Same sign-in rule the rest of the app uses: no session means back to /login. */
export function useRequireAuth() {
  const history = useHistory();
  useEffect(() => {
    if (!isAuthenticated()) history.replace('/login');
  }, [history]);
}

export const CowHeader: React.FC<{ title: string; subtitle?: string; backTo?: string; right?: React.ReactNode }> = ({
  title,
  subtitle,
  backTo = '/cow',
  right,
}) => {
  const history = useHistory();
  return (
    <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-ink-100/60">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
        <button
          onClick={() => history.push(backTo)}
          className="btn-press p-2.5 rounded-full bg-ink-50 text-ink-700 hover:bg-ink-100 transition flex-shrink-0"
          aria-label="Back"
        >
          <FaArrowLeft className="text-base" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-ink-900 tracking-tight truncate">{title}</h1>
          {subtitle && <p className="text-xs sm:text-sm text-ink-400 truncate">{subtitle}</p>}
        </div>
        {right}
      </div>
    </div>
  );
};

export const Card: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <div className={cx('bg-white rounded-2.5xl shadow-soft border border-ink-100/50 p-5', className)}>{children}</div>
);

export const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-semibold text-ink-700 mb-1.5">{children}</label>
);

const TONES = {
  ok: 'bg-brand-50 text-brand-700',
  warn: 'bg-amber-50 text-amber-700',
  bad: 'bg-red-50 text-red-600',
};
export const stageTone = (s: CowStage): keyof typeof TONES =>
  s === 'completed' || s === 'charging' ? 'ok' : s === 'cancelled' || s === 'noshow' || s === 'failed' ? 'bad' : 'warn';

export const StageBadge: React.FC<{ stage: CowStage }> = ({ stage }) => (
  <span className={cx('inline-block rounded-full px-2.5 py-1 text-xs font-semibold', TONES[stageTone(stage)])}>
    {stageLabel(stage)}
  </span>
);

export const Van: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 112 56" className={className} aria-hidden="true">
    <path d="M6 36c-6 0-6 10 0 10" fill="none" stroke="#f5b942" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="6" y="10" width="66" height="32" rx="5" fill="#7dab49" />
    <path d="M72 18h16l14 14v10H72z" fill="#4d6b2d" />
    <path d="M78 22h8l8 10H78z" fill="#e6f0d9" />
    <path d="M42 15L31 31h8l-2 11 12-17h-8z" fill="#fff" />
    <circle cx="26" cy="44" r="8" fill="#141813" stroke="#b0d084" strokeWidth="1.5" />
    <circle cx="26" cy="44" r="3" fill="#e6f0d9" />
    <circle cx="88" cy="44" r="8" fill="#141813" stroke="#b0d084" strokeWidth="1.5" />
    <circle cx="88" cy="44" r="3" fill="#e6f0d9" />
  </svg>
);

/** Battery bar showing the current charge and the target. */
export const BatteryBar: React.FC<{ start: number; target: number }> = ({ start, target }) => (
  <div>
    <div className="relative h-14 rounded-2xl bg-ink-900 p-1.5">
      <div className="relative h-full overflow-hidden rounded-xl bg-ink-800">
        <div className="absolute inset-y-0 left-0 bg-white/25" style={{ width: `${start}%` }} />
        <div
          className="absolute inset-y-0 bg-gradient-to-r from-brand-500 to-brand-300 transition-all"
          style={{ left: `${start}%`, width: `${Math.max(0, target - start)}%` }}
        />
      </div>
      <span className="absolute -right-1.5 top-1/2 h-5 w-1.5 -translate-y-1/2 rounded-r bg-ink-900" />
    </div>
    <div className="mt-2 flex justify-between text-xs font-semibold">
      <span className="text-ink-400">Now {start}%</span>
      <span className="text-brand-700">Target {target}%</span>
    </div>
  </div>
);

/** Live state-of-charge ring with the target marked on it (for dark backgrounds). */
export const SocRing: React.FC<{ soc: number; target: number }> = ({ soc, target }) => {
  const r = 70;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 180 180" className="mx-auto mt-3 h-52 w-52" role="img" aria-label={`Charge ${soc} percent, target ${target} percent`}>
      <defs>
        <linearGradient id="cowRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7dab49" />
          <stop offset="1" stopColor="#b0d084" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="90" r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="12" />
      <circle
        cx="90" cy="90" r={r} fill="none" stroke="url(#cowRing)" strokeWidth="12" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - soc / 100)} transform="rotate(-90 90 90)"
        style={{ transition: 'stroke-dashoffset 1s', filter: 'drop-shadow(0 0 8px rgba(148,191,92,.7))' }}
      />
      <line x1="90" y1="3" x2="90" y2="23" stroke="#f5b942" strokeWidth="4" strokeLinecap="round" transform={`rotate(${target * 3.6} 90 90)`} />
      <text x="90" y="98" textAnchor="middle" fill="#fff" fontSize="40" fontWeight="700">{soc}%</text>
      <text x="90" y="120" textAnchor="middle" fill="rgba(255,255,255,.6)" fontSize="11">target {target}%</text>
    </svg>
  );
};

/** Animated route: the driver heading to your pin (SMIL, so no extra CSS needed). */
const ROUTE = 'M30 96 C 100 96, 110 34, 180 44 S 280 78, 312 40';
export const RouteViz: React.FC = () => (
  <svg viewBox="0 0 340 120" className="mx-auto mt-4 w-full max-w-[340px]" role="img" aria-label="Driver heading to your location">
    <path d={ROUTE} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 12">
      <animate attributeName="stroke-dashoffset" from="0" to="-28" dur="1.4s" repeatCount="indefinite" />
    </path>
    <g transform="translate(312 40)">
      <circle r="14" fill="#94bf5c" opacity=".35">
        <animate attributeName="r" values="8;20" dur="1.8s" repeatCount="indefinite" />
        <animate attributeName="opacity" values=".6;0" dur="1.8s" repeatCount="indefinite" />
      </circle>
      <circle r="7" fill="#94bf5c" />
      <circle r="3" fill="#141813" />
    </g>
    <g>
      <circle r="14" fill="#7dab49" stroke="#fff" strokeWidth="2.5" />
      <path d="M1 -8L-5 2h4l-1 6 6-10H0z" fill="#141813" />
      <animateMotion dur="9s" repeatCount="indefinite" path={ROUTE} />
    </g>
  </svg>
);
