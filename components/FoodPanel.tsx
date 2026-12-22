'use client';
import Link from 'next/link';
import { useState } from 'react';
import { About, BadgeTag, Rich } from './Bits';
import { available, canReach, clock, countdown, givenBy, isLive, meals, stageOf } from '@/lib/rules';
import { claimFood, say, useBela } from '@/lib/store';
import type { Food } from '@/lib/types';
import { digits, own, tr } from '@/lib/lang';

export default function FoodPanel({ food: f }: { food: Food }) {
  const { db, user, now } = useBela(), [want, setWant] = useState<number | null>(null);
  if (!db) return null;
  const s = stageOf(db, f, now), n = available(db, f), from = db.users.find(u => u.id === f.donorId)!, free = s === 'give', step = free ? 5 : 1;
  const qty = Math.max(1, Math.min(want ?? (free ? 10 : 2), n)), need = free ? 'shelter' : 'buyer';
  /* One plain sentence explains why the button is missing. */
  const why = !isLive(s) || !user ? '' : user.role !== need ? (free ? tr('This gift is for shelters.') : user.role === 'shelter' ? (f.mode === 'both' ? tr('A gift for you from {time}, if any is left.', { time: clock(f.saleEnds) }) : tr('This food is only for sale.')) : tr('Only buyers can buy food.'))
    : !user.verified ? tr('A moderator is checking your shelter. You can ask for food after that.') : free && !canReach(f, from.area, user.area, now) ? tr('This food cannot reach {area} in time.', { area: own(user.area) }) : '';
  const go = () => { if (!claimFood(f.id, qty)) { say(free ? tr('{meals} requested. We are looking for a volunteer.', { meals: meals(qty) }) : tr('{meals} saved for you. Pay ৳{sum} in cash when you collect.', { meals: meals(qty), sum: qty * f.price })); setWant(null); } };
  return <section className="panel" aria-label={tr('Chosen food')}>
    <h2>{own(f.name)}</h2><p className="soft">{own(from.name)}, {own(from.area)}</p><BadgeTag given={givenBy(db, from)} />
    <About food={f} />
    <p className="left"><b>{countdown(f.safeAt - now)}</b> {tr('left to eat it safely')}</p>
    <p className="terms">{s === 'sale' ? <><Rich text={tr('**৳{price} a meal**, usually ৳{was}.', { price: f.price, was: f.was })} /> {tr(f.mode === 'both' ? tr('Whatever is unsold at {time} goes to shelters as a gift.') : tr('On sale until {time}.'), { time: clock(f.saleEnds) })}</>
      : s === 'give' ? <><Rich text={tr('**A gift for shelters.** Nothing to pay.')} /> {f.saleEnds ? tr('The sale is over.') : tr('The kitchen is gifting all of it.')}</> : s === 'gone' ? <Rich text={tr('**Every meal has a home.** Choose another dish.')} /> : <Rich text={tr('**Time is up.** This food is no longer offered.')} />}</p>
    {isLive(s) && (why ? <p className="terms"><b>{why}</b></p> : <div className="acts">
      <div className="step" role="group" aria-label={tr('Number of meals')}><button onClick={() => setWant(qty - step)} aria-label={tr('Fewer meals')}>−</button><output className="num">{digits(qty)}</output><button onClick={() => setWant(qty === 1 && step > 1 ? step : qty + step)} aria-label={tr('More meals')}>+</button></div>
      {user ? <button className="btn" onClick={go}>{tr(free ? tr('Request {meals}') : tr('Buy {meals}'), { meals: meals(qty) })}</button> : <Link className="btn" href="/signin">{tr(free ? tr('Sign in to request') : tr('Sign in to buy'))}</Link>}
    </div>)}
    {isLive(s) && <p className="stock num">{tr('{n} of {total} meals still here', { n, total: f.total })}</p>}
  </section>;
}
