// src/pages/cow/CowRequest.tsx
// 4-step request: vehicle (from My Vehicles) -> location -> time and charge -> quote.

import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { FaCar, FaMapMarkerAlt, FaPlus, FaCheck } from 'react-icons/fa';
import { getVehicles, getWallet } from '../../services/customerApi';
import { CustomerVehicle } from '../../types/auth';
import { CowAddress, CowChargeMode, CowEv, CowPref } from '../../types/cow';
import { addAddress, createJob, setVehicleSpec, useCowStore } from '../../services/cowApi';
import { CONNECTORS, EV_MODELS, PIN_RE, findModel, guessSpec } from '../../services/cowCatalog';
import { buildQuote, energyPlan, inr } from '../../services/cowPricing';
import { BatteryBar, Card, CowHeader, Label, cx, inputCls, primaryBtn, useRequireAuth } from '../../components/cow/CowUi';

const STEPS = ['Vehicle', 'Location', 'Time and charge', 'Quote'];
const vehicleName = (v: CustomerVehicle) =>
  `${v.vehicle_make ?? ''} ${v.vehicle_model ?? ''}`.trim() || v.vehicle_type || v.vehicle_number;

const Choice: React.FC<{ checked: boolean; onChange: () => void; title: string; sub?: string; icon: React.ReactNode }> = ({
  checked, onChange, title, sub, icon,
}) => (
  <button
    type="button"
    onClick={onChange}
    className={cx(
      'btn-press flex w-full items-center gap-3 rounded-2.5xl border bg-white p-4 text-left shadow-soft transition',
      checked ? 'border-brand-500 ring-2 ring-brand-200' : 'border-ink-100/60'
    )}
  >
    <span className={cx('grid h-11 w-11 flex-shrink-0 place-items-center rounded-2xl', checked ? 'bg-brand-600 text-white' : 'bg-ink-50 text-ink-400')}>{icon}</span>
    <span className="flex-1 min-w-0">
      <span className="block font-semibold text-ink-900">{title}</span>
      {sub && <span className="block truncate text-sm text-ink-400">{sub}</span>}
    </span>
    <span className={cx('grid h-6 w-6 place-items-center rounded-full border-2 text-xs', checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200')}>
      {checked && <FaCheck />}
    </span>
  </button>
);

function Seg<T extends string | boolean>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: Array<[T, string]> }) {
  return (
    <div className="grid rounded-2xl bg-ink-100/70 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }} role="radiogroup">
      {options.map(([k, l]) => (
        <button
          type="button" role="radio" aria-checked={value === k} key={String(k)} onClick={() => onChange(k)}
          className={cx('rounded-xl py-2.5 text-sm font-semibold transition', value === k ? 'bg-ink-900 text-white shadow-sm' : 'text-ink-500')}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

const CowRequest: React.FC = () => {
  useRequireAuth();
  const history = useHistory();
  const { addresses, specs } = useCowStore();

  const [step, setStep] = useState(0);
  const [vehicles, setVehicles] = useState<CustomerVehicle[]>([]);
  const [vLoading, setVLoading] = useState(true);
  const [evSel, setEvSel] = useState('');
  const [sp, setSp] = useState({ battery: '', connector: 'CCS2' });
  const [tEv, setTEv] = useState({ name: '', plate: '', battery: '', connector: 'CCS2' });

  const [adSel, setAdSel] = useState('');
  const [tAd, setTAd] = useState({ label: '', line: '', city: '', pin: '', notes: '' });
  const [saveAd, setSaveAd] = useState(false);

  const [later, setLater] = useState(false);
  const [when, setWhen] = useState('');
  const [pref, setPref] = useState<CowPref>({ mode: 'soc', startSoc: 20, targetSoc: 80, targetKwh: 15 });
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    getVehicles()
      .then((r) => setVehicles(r.vehicles))
      .catch(() => undefined)
      .finally(() => setVLoading(false));
    getWallet()
      .then((r) => setBalance(Number(r.wallet.balance)))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!vLoading && !evSel) setEvSel(vehicles[0]?.id ?? 'temp');
  }, [vLoading, vehicles, evSel]);
  useEffect(() => {
    if (!adSel) setAdSel(addresses[0]?.id ?? 'temp');
  }, [addresses, adSel]);

  const sel = vehicles.find((v) => v.id === evSel);
  const knownSpec = sel ? specs[sel.id] ?? guessSpec(sel.vehicle_make, sel.vehicle_model) : undefined;
  const typedSpec = Number(sp.battery) > 0 ? { battery: Number(sp.battery), connector: sp.connector } : undefined;
  let ev: CowEv | undefined;
  if (sel) {
    const s = knownSpec ?? typedSpec;
    if (s) ev = { id: sel.id, name: vehicleName(sel), plate: sel.vehicle_number, battery: s.battery, connector: s.connector };
  } else if (evSel === 'temp' && tEv.name.trim() && Number(tEv.battery) > 0) {
    ev = { name: tEv.name.trim(), plate: tEv.plate || undefined, battery: Number(tEv.battery), connector: tEv.connector };
  }

  const saved = addresses.find((a) => a.id === adSel);
  const address: CowAddress | undefined =
    adSel === 'temp'
      ? tAd.line.trim() && tAd.city.trim() && (!tAd.pin || PIN_RE.test(tAd.pin))
        ? { id: 'temp', label: tAd.label || undefined, line: tAd.line.trim(), city: tAd.city.trim(), pin: tAd.pin || undefined, notes: tAd.notes || undefined }
        : undefined
      : saved;

  const setP = <K extends keyof CowPref>(k: K, v: CowPref[K]) => setPref((p) => ({ ...p, [k]: v }));
  const okTime = (!later || (!!when && new Date(when) > new Date())) && pref.startSoc >= 0 && pref.startSoc < 100;
  const ok = [!!ev, !!address, okTime, true][step];
  const plan = ev ? energyPlan(ev, pref) : { startSoc: pref.startSoc, targetSoc: pref.targetSoc, kwh: 0 };
  const quote = step === 3 && ev ? buildQuote(ev, pref) : null;

  const confirm = () => {
    if (!ev || !address) return;
    if (sel && !knownSpec) setVehicleSpec(sel.id, { battery: ev.battery, connector: ev.connector });
    const finalAddress = adSel === 'temp' && saveAd ? addAddress({ label: address.label, line: address.line, city: address.city, pin: address.pin, notes: address.notes }) : address;
    const id = createJob({ ev, address: finalAddress, when: later ? new Date(when).toISOString() : null, pref });
    history.replace(`/cow/job/${id}`);
  };
  const back = () => (step ? setStep(step - 1) : history.push('/cow'));

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-brand-50 via-white to-white pb-32">
      <CowHeader title="Request charging" subtitle={`Step ${step + 1} of 4: ${STEPS[step]}`} backTo="/cow" />
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <div className="mb-5 flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => <div key={s} className={cx('h-1.5 flex-1 rounded-full transition-all', i <= step ? 'bg-brand-500' : 'bg-ink-100')} />)}
        </div>

        <div className="space-y-3 animate-fade-in" key={step}>
          {step === 0 && (
            <>
              <h2 className="text-xl font-bold text-ink-900">Which EV needs charging?</h2>
              {vLoading && <div className="skeleton h-16 w-full" />}
              {vehicles.map((v) => (
                <Choice key={v.id} checked={evSel === v.id} onChange={() => setEvSel(v.id)} icon={<FaCar />} title={vehicleName(v)} sub={v.vehicle_number} />
              ))}
              <Choice checked={evSel === 'temp'} onChange={() => setEvSel('temp')} icon={<FaPlus />} title="Use a different EV for this request" />

              {sel && !knownSpec && (
                <Card className="space-y-3">
                  <p className="text-sm text-ink-500">We need two details for {vehicleName(sel)} (saved for next time).</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Battery (kWh)</Label><input className={inputCls} type="number" inputMode="decimal" min="1" value={sp.battery} onChange={(e) => setSp({ ...sp, battery: e.target.value })} /></div>
                    <div><Label>Connector</Label><select className={inputCls} value={sp.connector} onChange={(e) => setSp({ ...sp, connector: e.target.value })}>{CONNECTORS.map((c) => <option key={c}>{c}</option>)}</select></div>
                  </div>
                </Card>
              )}
              {evSel === 'temp' && (
                <Card className="space-y-3">
                  <div>
                    <Label>Model</Label>
                    <input
                      className={inputCls} list="cow-ev-models" value={tEv.name}
                      onChange={(e) => { const m = findModel(e.target.value); setTEv(m ? { ...tEv, name: m.name, battery: String(m.battery), connector: m.connector } : { ...tEv, name: e.target.value }); }}
                    />
                    <datalist id="cow-ev-models">{EV_MODELS.map((m) => <option key={m.name} value={m.name} />)}</datalist>
                    <p className="mt-1 text-xs text-ink-300">Pick a common model to fill battery size and connector</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Battery (kWh)</Label><input className={inputCls} type="number" inputMode="decimal" min="1" value={tEv.battery} onChange={(e) => setTEv({ ...tEv, battery: e.target.value })} /></div>
                    <div><Label>Connector</Label><select className={inputCls} value={tEv.connector} onChange={(e) => setTEv({ ...tEv, connector: e.target.value })}>{CONNECTORS.map((c) => <option key={c}>{c}</option>)}</select></div>
                  </div>
                  <div><Label>Number plate (optional)</Label><input className={inputCls} placeholder="WB 02 AB 1234" value={tEv.plate} onChange={(e) => setTEv({ ...tEv, plate: e.target.value.toUpperCase() })} /></div>
                </Card>
              )}
              {!vLoading && vehicles.length === 0 && (
                <button onClick={() => history.push('/add-vehicle')} className="text-sm font-semibold text-brand-700">Add a vehicle to My Vehicles</button>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="text-xl font-bold text-ink-900">Where is the EV parked?</h2>
              {addresses.map((a) => (
                <Choice key={a.id} checked={adSel === a.id} onChange={() => setAdSel(a.id)} icon={<FaMapMarkerAlt />} title={a.label || a.line} sub={`${a.line}, ${a.city}${a.pin ? ' ' + a.pin : ''}`} />
              ))}
              <Choice checked={adSel === 'temp'} onChange={() => setAdSel('temp')} icon={<FaPlus />} title={addresses.length ? 'Use a different location for this request' : 'Enter the parking location'} />
              {adSel === 'temp' && (
                <Card className="space-y-3">
                  <div><Label>Address</Label><input className={inputCls} placeholder="Flat, building, street, area" value={tAd.line} onChange={(e) => setTAd({ ...tAd, line: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>City</Label><input className={inputCls} value={tAd.city} onChange={(e) => setTAd({ ...tAd, city: e.target.value })} /></div>
                    <div>
                      <Label>PIN code</Label>
                      <input className={inputCls} inputMode="numeric" maxLength={6} placeholder="700091" value={tAd.pin} onChange={(e) => setTAd({ ...tAd, pin: e.target.value.replace(/\D/g, '') })} />
                      {tAd.pin && !PIN_RE.test(tAd.pin) && <p className="mt-1 text-xs text-red-500">Enter 6 digits</p>}
                    </div>
                  </div>
                  <div><Label>Landmark or parking notes</Label><input className={inputCls} placeholder="Near gate 2, basement level" value={tAd.notes} onChange={(e) => setTAd({ ...tAd, notes: e.target.value })} /></div>
                  <div><Label>Name this place (optional)</Label><input className={inputCls} placeholder="Office" value={tAd.label} onChange={(e) => setTAd({ ...tAd, label: e.target.value })} /></div>
                  <label className="flex items-center gap-2 text-sm text-ink-500"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={saveAd} onChange={(e) => setSaveAd(e.target.checked)} />Save this place</label>
                </Card>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-xl font-bold text-ink-900">When and how much?</h2>
              <Seg<boolean> value={later} onChange={setLater} options={[[false, 'As soon as possible'], [true, 'Schedule']]} />
              {later && <div><Label>Date and time</Label><input className={inputCls} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></div>}
              <Card className="space-y-4">
                <BatteryBar start={Number(pref.startSoc)} target={plan.targetSoc} />
                <div>
                  <Label>Current charge: {pref.startSoc}%</Label>
                  <input type="range" min="0" max="99" className="w-full accent-brand-600" value={pref.startSoc} onChange={(e) => setP('startSoc', Number(e.target.value))} />
                </div>
                <Seg<CowChargeMode> value={pref.mode} onChange={(m) => setP('mode', m)} options={[['soc', 'Target %'], ['kwh', 'Set kWh'], ['fast', 'Fastest']]} />
                {pref.mode === 'soc' && (
                  <div>
                    <Label>Charge up to {pref.targetSoc}%</Label>
                    <input type="range" min="10" max="100" className="w-full accent-brand-600" value={pref.targetSoc} onChange={(e) => setP('targetSoc', Number(e.target.value))} />
                  </div>
                )}
                {pref.mode === 'kwh' && (
                  <div><Label>Energy to add (kWh)</Label><input className={inputCls} type="number" inputMode="decimal" min="1" value={pref.targetKwh} onChange={(e) => setP('targetKwh', Number(e.target.value))} /></div>
                )}
                {pref.mode === 'fast' && <p className="text-sm text-ink-400">Charges to 80%, the quickest way to get moving.</p>}
                <p className="rounded-2xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700">Adds about {plan.kwh} kWh</p>
              </Card>
            </>
          )}

          {step === 3 && quote && ev && address && (
            <>
              <h2 className="text-xl font-bold text-ink-900">Your quote</h2>
              <Card>
                <p className="text-lg font-bold text-ink-900">{ev.name}</p>
                <p className="text-sm text-ink-400">{address.label || address.line}, {quote.plan.startSoc}% to {quote.plan.targetSoc}%, {quote.plan.kwh} kWh</p>
                <div className="relative my-4 border-t-2 border-dashed border-ink-100" />
                <dl className="space-y-2 text-sm">
                  {quote.items.map((i) => (
                    <div key={i.label} className="flex justify-between gap-4"><dt className="text-ink-400">{i.label}</dt><dd className="flex-shrink-0 font-medium">{inr(i.amount)}</dd></div>
                  ))}
                  <div className="flex justify-between"><dt className="text-ink-400">GST (18%)</dt><dd className="font-medium">{inr(quote.gst)}</dd></div>
                </dl>
                <div className="mt-4 flex items-end justify-between">
                  <span className="text-sm font-semibold text-ink-700">Estimated total</span>
                  <span className="text-3xl font-bold text-brand-700">{inr(quote.total)}</span>
                </div>
                <p className="mt-3 text-xs text-ink-300">Final price uses the energy actually delivered and is charged to your TransEV wallet when the service ends.</p>
              </Card>
              {balance !== null && balance < quote.total && (
                <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
                  Your wallet has {inr(balance)}, less than this estimate.{' '}
                  <button onClick={() => history.push('/wallet')} className="font-semibold underline">Add money</button> before the service ends.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-ink-100 bg-white/90 p-4 backdrop-blur-xl pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <div className="mx-auto flex max-w-2xl gap-3">
          {step > 0 && <button onClick={back} className="btn-press rounded-2xl border border-ink-100 bg-white px-5 py-3 font-semibold text-ink-700">Back</button>}
          {step < 3 ? (
            <button className={primaryBtn} disabled={!ok} onClick={() => setStep(step + 1)}>Continue</button>
          ) : (
            <button className={primaryBtn} onClick={confirm}>Confirm request{quote ? `, ${inr(quote.total)}` : ''}</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CowRequest;
