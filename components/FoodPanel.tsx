'use client';
import Link from 'next/link';
import { useState } from 'react';
import { About, BadgeTag } from './Bits';
import { available, canReach, clock, countdown, givenBy, isLive, meals, stageOf } from '@/lib/rules';
import { claimFood, say, useBela } from '@/lib/store';
import type { Food } from '@/lib/types';

export default function FoodPanel({ food: f }: { food: Food }) {
  const { db, user, now } = useBela(), [want, setWant] = useState<number | null>(null);
  if (!db) return null;
  const s = stageOf(db, f, now), n = available(db, f), from = db.users.find(u => u.id === f.donorId)!, free = s === 'give', step = free ? 5 : 1;
  const qty = Math.max(1, Math.min(want ?? (free ? 10 : 2), n)), need = free ? 'shelter' : 'buyer';
  /* One plain sentence explains why the button is missing. */
  const why = !isLive(s) || !user ? '' : user.role !== need ? (free ? 'This gift is for shelters.' : user.role === 'shelter' ? (f.mode === 'both' ? `A gift for you from ${clock(f.saleEnds)}, if any is left.` : 'This food is only for sale.') : 'Only buyers can buy food.')
    : !user.verified ? 'A moderator is checking your shelter. You can ask for food after that.' : free && !canReach(f, from.area, user.area, now) ? `This food cannot reach ${user.area} in time.` : '';
  const go = () => { if (!claimFood(f.id, qty)) { say(free ? `${meals(qty)} requested. We are looking for a volunteer.` : `${meals(qty)} saved for you. Pay ৳${qty * f.price} in cash when you collect.`); setWant(null); } };
  return <section className="panel" aria-label="Chosen food">
    <h2>{f.name}</h2><p className="soft">{from.name}, {from.area}</p><BadgeTag given={givenBy(db, from)} />
    <About food={f} />
    <p className="left"><b>{countdown(f.safeAt - now)}</b> left to eat it safely</p>
    <p className="terms">{s === 'sale' ? <><strong>৳{f.price} a meal</strong>, usually ৳{f.was}. {f.mode === 'both' ? `Whatever is unsold at ${clock(f.saleEnds)} goes to shelters as a gift.` : `On sale until ${clock(f.saleEnds)}.`}</>
      : s === 'give' ? <><strong>A gift for shelters.</strong> Nothing to pay. {f.saleEnds ? 'The sale is over.' : 'The kitchen is gifting all of it.'}</> : s === 'gone' ? <><strong>Every meal has a home.</strong> Choose another dish.</> : <><strong>Time is up.</strong> This food is no longer offered.</>}</p>
    {isLive(s) && (why ? <p className="terms"><b>{why}</b></p> : <div className="acts">
      <div className="step" role="group" aria-label="Number of meals"><button onClick={() => setWant(qty - step)} aria-label="Fewer meals">−</button><output className="num">{qty}</output><button onClick={() => setWant(qty === 1 && step > 1 ? step : qty + step)} aria-label="More meals">+</button></div>
      {user ? <button className="btn" onClick={go}>{free ? 'Request' : 'Buy'} {meals(qty)}</button> : <Link className="btn" href="/signin">Sign in to {free ? 'request' : 'buy'}</Link>}
    </div>)}
    {isLive(s) && <p className="stock num">{n} of {f.total} meals still here</p>}
  </section>;
}
