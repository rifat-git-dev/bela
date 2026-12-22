'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Contains, Dish, Only, Rich } from '@/components/Bits';
import { COOKED, DISHES, MAX_ABOUT, STORAGE, clock, givenBy, meals, nextBadge, short } from '@/lib/rules';
import { planFood, postFood, useBela, type NewFood } from '@/lib/store';
import type { Mode, Storage } from '@/lib/types';
import { digits, latin, tr } from '@/lib/lang';

function Form() {
  const { db, user, now } = useBela(), router = useRouter(), [tried, setTried] = useState(false);
  const [v, setV] = useState<NewFood>({ name: tr('Biryani'), about: tr(DISHES[0][2]), has: null, art: 'biryani', total: 20, cookedAgo: 30, storage: 'hot', mode: 'give', price: 0, was: 0 });
  if (!db || !user) return null;
  const put = (p: Partial<NewFood>) => setV(o => ({ ...o, ...p })), plan = planFood(v, db.settings, now), e = plan.errors, next = nextBadge(givenBy(db, user)), num = (s: string) => Math.max(0, Math.floor(+latin(s) || 0));
  const MODES: [Mode, string, string][] = [['give', 'Gift it', next ? tr('Shelters pay nothing, and it counts toward your {name} badge.', { name: tr(next.name) }) : 'Shelters pay nothing, and it counts toward your total.'], ['both', 'Sell first, then gift the rest', 'Unsold meals become a gift for shelters by themselves.'], ['sell', 'Only sell at a low price', 'Buyers collect it from you. This does not count toward a badge.']];
  return <div className="wrap slim"><h1>{tr('Share food')}</h1><p className="lead">{tr('Six short questions. Your food appears right away.')}</p>
    <form className="form" noValidate onSubmit={x => { x.preventDefault(); setTried(true); if (Object.values(e).some(Boolean)) return; if (!postFood(v)) router.push('/give'); }}>
      <fieldset><legend><h2>{tr('What food is it?')}</h2></legend><div className="foods">{DISHES.map(([art, name, about]) => <label className="pick" key={art}><input type="radio" name="art" checked={v.art === art} onChange={() => put({ art, name: tr(name), about: tr(about), has: null })} /><span><Dish art={art} />{tr(name)}</span></label>)}</div>
        <label className="field"><span>{tr('Name people will see')}</span><input className="input" value={v.name} maxLength={40} onChange={x => put({ name: x.target.value })} />{tried && e.name && <p className="err">{e.name}</p>}</label>
        <label className="field" style={{ marginTop: 16 }}><span>{tr('Describe it')}</span><textarea className="input" rows={2} value={v.about} maxLength={MAX_ABOUT} onChange={x => put({ about: x.target.value })} /><small>{tr('How it is cooked, how spicy it is, who it suits.')}</small>{tried && e.about && <p className="err">{e.about}</p>}</label></fieldset>
      <fieldset><legend><h2>{tr('What is in it?')}</h2></legend><p className="sub">{tr('Some people cannot eat these because of health or faith.')}</p><Contains value={v.has} onChange={has => put({ has })} />{tried && e.has && <p className="err" style={{ marginTop: 8 }}>{e.has}</p>}</fieldset>
      <label className="field"><h2>{tr('How many meals?')}</h2><input className="input num" inputMode="numeric" style={{ maxWidth: 180 }} value={digits(v.total || '')} onChange={x => put({ total: num(x.target.value) })} />{tried && e.total && <p className="err">{e.total}</p>}</label>
      <label className="field"><h2>{tr('When was it cooked?')}</h2><select className="input" style={{ maxWidth: 320 }} value={v.cookedAgo} onChange={x => put({ cookedAgo: +x.target.value })}>{COOKED.map(([m, t]) => <option key={m} value={m}>{tr(t)}</option>)}</select></label>
      <fieldset><legend><h2>{tr('How is it kept?')}</h2></legend><div className="opts three">{(Object.keys(STORAGE) as Storage[]).map(k => <label className="pick" key={k}><input type="radio" name="storage" checked={v.storage === k} onChange={() => put({ storage: k })} /><span><b>{tr(STORAGE[k])}</b>{tr('Safe for {n} hours', { n: db.settings.hours[k] })}</span></label>)}</div>
        <p className="until" style={{ marginTop: 12 }} aria-live="polite">{e.time ? <span className="err">{e.time}</span> : <Rich text={tr('People can eat it until **{time}**. That is {left} from now.', { time: clock(plan.safeAt), left: short(plan.safeAt - now) })} />}</p></fieldset>
      <fieldset><legend><h2>{tr('What should happen to it?')}</h2></legend><div className="opts">{MODES.map(([k, t, d]) => <label className="pick" key={k}><input type="radio" name="mode" checked={v.mode === k} onChange={() => put({ mode: k })} /><span><b>{tr(t)}{k === 'give' && <em> ({tr('recommended')})</em>}</b>{tr(d)}</span></label>)}</div></fieldset>
      {v.mode !== 'give' && <div><div className="two"><label className="field"><span>{tr('Usual price of a meal (৳)')}</span><input className="input num" inputMode="numeric" value={digits(v.was || '')} onChange={x => put({ was: num(x.target.value) })} /></label><label className="field"><span>{tr('Your price (৳)')}</span><input className="input num" inputMode="numeric" value={digits(v.price || '')} onChange={x => put({ price: num(x.target.value) })} /><small>{v.was ? tr('At most ৳{n}', { n: plan.maxPrice }) : tr('At most {n}% of the usual price', { n: db.settings.maxPricePercent })}</small></label></div>{(tried || (v.price > 0 && v.was > 0)) && e.price && <p className="err" style={{ marginTop: 8 }}>{e.price}</p>}{!e.time && <p className="soft" style={{ marginTop: 10 }}>{tr('The sale ends at {time}.', { time: clock(plan.saleEnds) })}</p>}</div>}
      <div><button className="btn">{v.total ? tr(v.mode === 'give' ? tr('Gift {meals}') : tr('Put on Bela: {meals}'), { meals: meals(v.total) }) : v.mode === 'give' ? tr('Gift') : tr('Put on Bela')}</button>{tried && Object.values(e).some(Boolean) && <p className="err" role="alert" style={{ marginTop: 10 }}>{Object.values(e).find(Boolean)}</p>}</div>
    </form></div>;
}
export default function Page() { return <Only roles={['donor']}><Form /></Only>; }
