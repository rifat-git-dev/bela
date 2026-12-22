'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Contains, Dish, Only } from '@/components/Bits';
import { COOKED, DISHES, MAX_ABOUT, STORAGE, clock, givenBy, meals, nextBadge, short } from '@/lib/rules';
import { planFood, postFood, useBela, type NewFood } from '@/lib/store';
import type { Mode, Storage } from '@/lib/types';

function Form() {
  const { db, user, now } = useBela(), router = useRouter(), [tried, setTried] = useState(false);
  const [v, setV] = useState<NewFood>({ name: 'Biryani', about: DISHES[0][2], has: null, art: 'biryani', total: 20, cookedAgo: 30, storage: 'hot', mode: 'give', price: 0, was: 0 });
  if (!db || !user) return null;
  const put = (p: Partial<NewFood>) => setV(o => ({ ...o, ...p })), plan = planFood(v, db.settings, now), e = plan.errors, next = nextBadge(givenBy(db, user)), num = (s: string) => Math.max(0, Math.floor(+s || 0));
  const MODES: [Mode, string, string][] = [['give', 'Gift it', next ? `Shelters pay nothing, and it counts toward your ${next.name} badge.` : 'Shelters pay nothing, and it counts toward your total.'], ['both', 'Sell first, then gift the rest', 'Unsold meals become a gift for shelters by themselves.'], ['sell', 'Only sell at a low price', 'Buyers collect it from you. This does not count toward a badge.']];
  return <div className="wrap slim"><h1>Share food</h1><p className="lead">Six short questions. Your food appears right away.</p>
    <form className="form" noValidate onSubmit={x => { x.preventDefault(); setTried(true); if (Object.values(e).some(Boolean)) return; if (!postFood(v)) router.push('/give'); }}>
      <fieldset><legend><h2>What food is it?</h2></legend><div className="foods">{DISHES.map(([art, name, about]) => <label className="pick" key={art}><input type="radio" name="art" checked={v.art === art} onChange={() => put({ art, name, about, has: null })} /><span><Dish art={art} />{name}</span></label>)}</div>
        <label className="field"><span>Name people will see</span><input className="input" value={v.name} maxLength={40} onChange={x => put({ name: x.target.value })} />{tried && e.name && <p className="err">{e.name}</p>}</label>
        <label className="field" style={{ marginTop: 16 }}><span>Describe it</span><textarea className="input" rows={2} value={v.about} maxLength={MAX_ABOUT} onChange={x => put({ about: x.target.value })} /><small>How it is cooked, how spicy it is, who it suits.</small>{tried && e.about && <p className="err">{e.about}</p>}</label></fieldset>
      <fieldset><legend><h2>What is in it?</h2></legend><p className="sub">Some people cannot eat these because of health or faith.</p><Contains value={v.has} onChange={has => put({ has })} />{tried && e.has && <p className="err" style={{ marginTop: 8 }}>{e.has}</p>}</fieldset>
      <label className="field"><h2>How many meals?</h2><input className="input num" inputMode="numeric" style={{ maxWidth: 180 }} value={v.total || ''} onChange={x => put({ total: num(x.target.value) })} />{tried && e.total && <p className="err">{e.total}</p>}</label>
      <label className="field"><h2>When was it cooked?</h2><select className="input" style={{ maxWidth: 320 }} value={v.cookedAgo} onChange={x => put({ cookedAgo: +x.target.value })}>{COOKED.map(([m, t]) => <option key={m} value={m}>{t}</option>)}</select></label>
      <fieldset><legend><h2>How is it kept?</h2></legend><div className="opts three">{(Object.keys(STORAGE) as Storage[]).map(k => <label className="pick" key={k}><input type="radio" name="storage" checked={v.storage === k} onChange={() => put({ storage: k })} /><span><b>{STORAGE[k]}</b>Safe for {db.settings.hours[k]} hours</span></label>)}</div>
        <p className="until" style={{ marginTop: 12 }} aria-live="polite">{e.time ? <span className="err">{e.time}</span> : <>People can eat it until <b>{clock(plan.safeAt)}</b>. That is {short(plan.safeAt - now)} from now.</>}</p></fieldset>
      <fieldset><legend><h2>What should happen to it?</h2></legend><div className="opts">{MODES.map(([k, t, d]) => <label className="pick" key={k}><input type="radio" name="mode" checked={v.mode === k} onChange={() => put({ mode: k })} /><span><b>{t}{k === 'give' && <em> (recommended)</em>}</b>{d}</span></label>)}</div></fieldset>
      {v.mode !== 'give' && <div><div className="two"><label className="field"><span>Usual price of a meal (৳)</span><input className="input num" inputMode="numeric" value={v.was || ''} onChange={x => put({ was: num(x.target.value) })} /></label><label className="field"><span>Your price (৳)</span><input className="input num" inputMode="numeric" value={v.price || ''} onChange={x => put({ price: num(x.target.value) })} /><small>{v.was ? `At most ৳${plan.maxPrice}` : `At most ${db.settings.maxPricePercent}% of the usual price`}</small></label></div>{(tried || (v.price > 0 && v.was > 0)) && e.price && <p className="err" style={{ marginTop: 8 }}>{e.price}</p>}{!e.time && <p className="soft" style={{ marginTop: 10 }}>The sale ends at {clock(plan.saleEnds)}.</p>}</div>}
      <div><button className="btn">{v.mode === 'give' ? 'Gift' : 'Put on Bela'}{v.total ? `${v.mode === 'give' ? ' ' : ': '}${meals(v.total)}` : ''}</button>{tried && Object.values(e).some(Boolean) && <p className="err" role="alert" style={{ marginTop: 10 }}>{Object.values(e).find(Boolean)}</p>}</div>
    </form></div>;
}
export default function Page() { return <Only roles={['donor']}><Form /></Only>; }
