'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dish, Only } from '@/components/Bits';
import { STORAGE, clock, givenBy, meals, nextBadge, short } from '@/lib/rules';
import { planFood, postFood, useBela, type NewFood } from '@/lib/store';
import type { Art, Mode, Storage } from '@/lib/types';

const DISHES: [Art, string][] = [['biryani', 'Biryani'], ['khichuri', 'Khichuri'], ['polao', 'Polao'], ['roast', 'Meat curry'], ['dal', 'Dal'], ['sabji', 'Vegetables'], ['paratha', 'Bread'], ['sweets', 'Sweets']];
const AGO: [number, string][] = [[0, 'Just now'], [30, '30 minutes ago'], [60, '1 hour ago'], [120, '2 hours ago'], [180, '3 hours ago'], [360, '6 hours ago'], [720, '12 hours ago']];

function Form() {
  const { db, user, now } = useBela(), router = useRouter(), [tried, setTried] = useState(false);
  const [v, setV] = useState<NewFood>({ name: 'Biryani', art: 'biryani', total: 20, cookedAgo: 30, storage: 'hot', mode: 'give', price: 0, was: 0 });
  if (!db || !user) return null;
  const put = (p: Partial<NewFood>) => setV(o => ({ ...o, ...p })), plan = planFood(v, db.settings, now), e = plan.errors, next = nextBadge(givenBy(db, user)), num = (s: string) => Math.max(0, Math.floor(+s || 0));
  const MODES: [Mode, string, string][] = [['give', 'Gift it', next ? `Shelters pay nothing, and it counts toward your ${next.name} badge.` : 'Shelters pay nothing, and it counts toward your total.'], ['both', 'Sell first, then gift the rest', 'Unsold meals become a gift for shelters by themselves.'], ['sell', 'Only sell at a low price', 'Buyers collect it from you. This does not count toward a badge.']];
  return <div className="wrap slim"><h1>Share food</h1><p className="lead">Five short questions. Your food appears right away.</p>
    <form className="form" noValidate onSubmit={x => { x.preventDefault(); setTried(true); if (Object.values(e).some(Boolean)) return; if (!postFood(v)) router.push('/give'); }}>
      <fieldset><legend><h2>What food is it?</h2></legend><div className="foods">{DISHES.map(([art, name]) => <label className="pick" key={art}><input type="radio" name="art" checked={v.art === art} onChange={() => put({ art, name })} /><span><Dish art={art} />{name}</span></label>)}</div>
        <label className="field"><span>Name people will see</span><input className="input" value={v.name} maxLength={40} onChange={x => put({ name: x.target.value })} />{tried && e.name && <p className="err">{e.name}</p>}</label></fieldset>
      <label className="field"><h2>How many meals?</h2><input className="input num" inputMode="numeric" style={{ maxWidth: 180 }} value={v.total || ''} onChange={x => put({ total: num(x.target.value) })} />{tried && e.total && <p className="err">{e.total}</p>}</label>
      <label className="field"><h2>When was it cooked?</h2><select className="input" style={{ maxWidth: 320 }} value={v.cookedAgo} onChange={x => put({ cookedAgo: +x.target.value })}>{AGO.map(([m, t]) => <option key={m} value={m}>{t}</option>)}</select></label>
      <fieldset><legend><h2>How is it kept?</h2></legend><div className="opts three">{(Object.keys(STORAGE) as Storage[]).map(k => <label className="pick" key={k}><input type="radio" name="storage" checked={v.storage === k} onChange={() => put({ storage: k })} /><span><b>{STORAGE[k]}</b>Safe for {db.settings.hours[k]} hours</span></label>)}</div>
        <p className="until" style={{ marginTop: 12 }} aria-live="polite">{e.time ? <span className="err">{e.time}</span> : <>People can eat it until <b>{clock(plan.safeAt)}</b>. That is {short(plan.safeAt - now)} from now.</>}</p></fieldset>
      <fieldset><legend><h2>What should happen to it?</h2></legend><div className="opts">{MODES.map(([k, t, d]) => <label className="pick" key={k}><input type="radio" name="mode" checked={v.mode === k} onChange={() => put({ mode: k })} /><span><b>{t}{k === 'give' && <em> (recommended)</em>}</b>{d}</span></label>)}</div></fieldset>
      {v.mode !== 'give' && <div><div className="two"><label className="field"><span>Usual price of a meal (৳)</span><input className="input num" inputMode="numeric" value={v.was || ''} onChange={x => put({ was: num(x.target.value) })} /></label><label className="field"><span>Your price (৳)</span><input className="input num" inputMode="numeric" value={v.price || ''} onChange={x => put({ price: num(x.target.value) })} /><small>{v.was ? `At most ৳${plan.maxPrice}` : `At most ${db.settings.maxPricePercent}% of the usual price`}</small></label></div>{(tried || (v.price > 0 && v.was > 0)) && e.price && <p className="err" style={{ marginTop: 8 }}>{e.price}</p>}{!e.time && <p className="soft" style={{ marginTop: 10 }}>The sale ends at {clock(plan.saleEnds)}.</p>}</div>}
      <div><button className="btn">{v.mode === 'give' ? 'Gift' : 'Put on Bela'}{v.total ? `${v.mode === 'give' ? ' ' : ': '}${meals(v.total)}` : ''}</button>{tried && Object.values(e).some(Boolean) && <p className="err" role="alert" style={{ marginTop: 10 }}>{Object.values(e).find(Boolean)}</p>}</div>
    </form></div>;
}
export default function Page() { return <Only roles={['donor']}><Form /></Only>; }
