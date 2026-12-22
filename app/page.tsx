'use client';
import { useState } from 'react';
import { Dish } from '@/components/Bits';
import FoodPanel from '@/components/FoodPanel';
import Thala from '@/components/Thala';
import { HOUR, available, canReach, isLive, short, stageOf } from '@/lib/rules';
import { freshEvening, useBela } from '@/lib/store';
import { digits, own, tr } from '@/lib/lang';

export default function Home() {
  const { db, user, now } = useBela(), [pick, setPick] = useState(''), [show, setShow] = useState<'all' | 'give' | 'sale'>('all');
  const near = (db?.foods ?? []).filter(f => !f.hidden && f.safeAt > now - 5 * HOUR).sort((a, b) => a.safeAt - b.safeAt);
  const live = db ? near.filter(f => isLive(stageOf(db, f, now))) : [], best = db && live.find(f => stageOf(db, f, now) === (user?.role === 'buyer' ? 'sale' : 'give') && (user?.role !== 'shelter' || canReach(f, db.users.find(u => u.id === f.donorId)!.area, user.area, now)));
  const chosen = near.find(f => f.id === pick) ?? best ?? live[0], rows = db ? live.filter(f => show === 'all' || stageOf(db, f, now) === show) : [];
  return <>
    <div className="home">
      <div className="words"><h1>{tr('Eat before the spoon comes round.')}</h1><p className="lead">{tr('Kitchens share the food they could not serve. Shelters receive it as a gift. Anyone can buy some at a low price.')}</p>
        {chosen ? <FoodPanel key={chosen.id} food={chosen} /> : db && <div className="panel"><h2>{tr('The plate is empty.')}</h2><p className="terms">{tr('No kitchen has extra food right now.')}</p><button className="btn" onClick={freshEvening}>{tr('Load sample food')}</button></div>}</div>
      <Thala foods={near.filter(f => f.id === chosen?.id || (db && stageOf(db, f, now) !== 'gone'))} chosen={chosen?.id} onChoose={setPick} />
    </div>
    {db && live.length > 0 && <section className="wrap"><h2>{tr('All food right now')}</h2>
      <div className="filter" role="group" aria-label={tr('Show')}>{([['all', 'Everything'], ['give', 'Gifts'], ['sale', 'Low price']] as const).map(([k, name]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{tr(name)}</button>)}</div>
      {rows.length ? <ul className="rows">{rows.map(f => { const from = db.users.find(u => u.id === f.donorId)!, sale = stageOf(db, f, now) === 'sale';
        return <li key={f.id}><button className="row" onClick={() => { setPick(f.id); scrollTo({ top: 0, behavior: 'smooth' }); }}><span className="thumb"><Dish art={f.art} /></span><span><h3>{own(f.name)}</h3><p className="soft">{own(from.name)}, {own(from.area)}</p><p>{own(f.about)}</p></span><span className={sale ? 'is-sale' : 'is-give'}>{sale ? `৳${digits(f.price)}` : tr('Gift')}</span><span className="num">{tr('{n} left', { n: available(db, f) })}<br /><span className="soft">{short(f.safeAt - now)}</span></span></button></li>; })}</ul>
        : <p className="empty">{tr('Nothing here at the moment. Try “Everything”.')}</p>}
    </section>}
  </>;
}
