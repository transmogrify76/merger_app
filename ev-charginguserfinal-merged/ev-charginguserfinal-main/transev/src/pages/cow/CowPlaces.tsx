// src/pages/cow/CowPlaces.tsx
// Saved parking places for Charger on Wheels requests. Vehicles are managed in
// the existing My Vehicles screen (/add-vehicle).

import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { FaMapMarkerAlt, FaTrash, FaCar } from 'react-icons/fa';
import { addAddress, removeAddress, useCowStore } from '../../services/cowApi';
import { PIN_RE } from '../../services/cowCatalog';
import { Card, CowHeader, Label, cx, inputCls, primaryBtn, useRequireAuth } from '../../components/cow/CowUi';

const blank = { label: '', line: '', city: '', pin: '', notes: '' };

const CowPlaces: React.FC = () => {
  useRequireAuth();
  const history = useHistory();
  const { addresses } = useCowStore();
  const [f, setF] = useState(blank);
  const valid = !!f.line.trim() && !!f.city.trim() && (!f.pin || PIN_RE.test(f.pin));

  const save = () => {
    addAddress({ label: f.label.trim() || undefined, line: f.line.trim(), city: f.city.trim(), pin: f.pin || undefined, notes: f.notes.trim() || undefined });
    setF(blank);
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-brand-50 via-white to-white pb-10">
      <CowHeader title="Saved places" subtitle="Where you usually park" />
      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {addresses.length === 0 ? (
          <p className="rounded-2.5xl border border-dashed border-ink-200 bg-white/70 p-5 text-center text-sm text-ink-400">No saved places yet. Add one below so requests take fewer taps.</p>
        ) : (
          <ul className="space-y-2.5">
            {addresses.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-2.5xl border border-ink-100/50 bg-white px-4 py-3.5 shadow-soft">
                <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600"><FaMapMarkerAlt /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink-900">{a.label || a.line}</span>
                  <span className="block truncate text-sm text-ink-400">{a.line}, {a.city}{a.pin ? ' ' + a.pin : ''}</span>
                </span>
                <button onClick={() => removeAddress(a.id)} aria-label="Remove place" className="btn-press rounded-full p-2.5 text-red-500 hover:bg-red-50"><FaTrash /></button>
              </li>
            ))}
          </ul>
        )}

        <Card className="space-y-3">
          <h2 className="font-bold text-ink-900">Add a place</h2>
          <div><Label>Name</Label><input className={inputCls} placeholder="Home, Office" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></div>
          <div><Label>Address</Label><input className={inputCls} placeholder="Flat, building, street, area" value={f.line} onChange={(e) => setF({ ...f, line: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>City</Label><input className={inputCls} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
            <div>
              <Label>PIN code</Label>
              <input className={inputCls} inputMode="numeric" maxLength={6} placeholder="700091" value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, '') })} />
            </div>
          </div>
          <div><Label>Landmark or parking notes</Label><input className={inputCls} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
          <button className={cx(primaryBtn)} disabled={!valid} onClick={save}>Add place</button>
        </Card>

        <button onClick={() => history.push('/add-vehicle')} className="btn-press card-interactive flex w-full items-center gap-3 rounded-2.5xl border border-ink-100/50 bg-white p-4 text-left shadow-soft">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><FaCar /></span>
          <span className="flex-1"><span className="block font-semibold text-ink-900">Manage vehicles</span><span className="block text-sm text-ink-400">Your vehicles are shared with charging stations</span></span>
        </button>
      </div>
    </div>
  );
};

export default CowPlaces;
