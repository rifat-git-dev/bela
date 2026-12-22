'use client';
import Link from 'next/link';
import { Only } from '@/components/Bits';
import Job from '@/components/Job';
import { canReach, isOpen, meals, ranOut } from '@/lib/rules';
import { useBela } from '@/lib/store';
import type { Claim } from '@/lib/types';
import { tr } from '@/lib/lang';

const List = ({ title, items, none }: { title: string; items: Claim[]; none?: string }) => items.length || none ? <section className="gap"><h2>{title}</h2>{items.length ? <ul className="rows" style={{ marginTop: 12 }}>{items.map(c => <Job key={c.id} claim={c} />)}</ul> : <p className="sub">{none}</p>}</section> : null;

function My() {
  const { db, user, now } = useBela(); if (!db || !user) return null;
  const food = (c: Claim) => db.foods.find(f => f.id === c.foodId)!, area = (id: string) => db.users.find(u => u.id === id)!.area, active = (c: Claim) => isOpen(c) && !ranOut(c, food(c), now);
  const newest = [...db.claims].sort((a, b) => b.at - a.at);
  if (user.role === 'volunteer') {
    const mine = newest.filter(c => c.volunteerId === user.id), carried = mine.reduce((n, c) => n + (c.status === 'delivered' ? c.qty : 0), 0);
    const open = newest.filter(c => c.status === 'requested' && canReach(food(c), area(food(c).donorId), area(c.userId), now)).sort((a, b) => food(a).safeAt - food(b).safeAt);
    return <div className="wrap"><h1>{tr('Deliveries')}</h1><p className="lead">{carried ? `${tr('You have carried {meals} so far.', { meals: meals(carried) })} ` : ''}{tr('Take a delivery, collect the food, then hand it to the shelter.')}</p>
      <List title={tr('Yours now')} items={mine.filter(active)} none={tr('Nothing yet. Take one from the list below.')} /><List title={tr('Waiting for a volunteer')} items={open} none={tr('Every request has a volunteer. Check again soon.')} /><List title={tr('Finished')} items={mine.filter(c => !active(c))} /></div>;
  }
  const mine = newest.filter(c => c.userId === user.id), shelter = user.role === 'shelter';
  return <div className="wrap"><h1>{shelter ? tr('My requests') : tr('My orders')}</h1><p className="lead">{shelter ? tr('A volunteer brings the food to you. Give them your code when it arrives.') : tr('Show your code at the kitchen and pay in cash.')}</p>
    {!user.verified && <p className="empty">{tr('A moderator is checking your shelter. You can ask for food after that.')}</p>}
    {mine.length ? <><List title={tr('Now')} items={mine.filter(active)} none={tr('Nothing open right now.')} /><List title={tr('Before')} items={mine.filter(c => !active(c))} /></> : <div className="empty"><p>{shelter ? tr('You have not asked for any food yet.') : tr('You have not bought anything yet.')}</p><Link className="btn" href="/">{tr('Find food')}</Link></div>}</div>;
}
export default function Page() { return <Only roles={['buyer', 'shelter', 'volunteer']}><My /></Only>; }
