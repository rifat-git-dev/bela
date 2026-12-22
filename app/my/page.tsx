'use client';
import Link from 'next/link';
import { Only } from '@/components/Bits';
import Job from '@/components/Job';
import { canReach, isOpen, meals, ranOut } from '@/lib/rules';
import { useBela } from '@/lib/store';
import type { Claim } from '@/lib/types';

const List = ({ title, items, none }: { title: string; items: Claim[]; none?: string }) => items.length || none ? <section className="gap"><h2>{title}</h2>{items.length ? <ul className="rows" style={{ marginTop: 12 }}>{items.map(c => <Job key={c.id} claim={c} />)}</ul> : <p className="sub">{none}</p>}</section> : null;

function My() {
  const { db, user, now } = useBela(); if (!db || !user) return null;
  const food = (c: Claim) => db.foods.find(f => f.id === c.foodId)!, area = (id: string) => db.users.find(u => u.id === id)!.area, active = (c: Claim) => isOpen(c) && !ranOut(c, food(c), now);
  const newest = [...db.claims].sort((a, b) => b.at - a.at);
  if (user.role === 'volunteer') {
    const mine = newest.filter(c => c.volunteerId === user.id), carried = mine.reduce((n, c) => n + (c.status === 'delivered' ? c.qty : 0), 0);
    const open = newest.filter(c => c.status === 'requested' && canReach(food(c), area(food(c).donorId), area(c.userId), now)).sort((a, b) => food(a).safeAt - food(b).safeAt);
    return <div className="wrap"><h1>Deliveries</h1><p className="lead">{carried ? `You have carried ${meals(carried)} so far. ` : ''}Take a delivery, collect the food, then hand it to the shelter.</p>
      <List title="Yours now" items={mine.filter(active)} none="Nothing yet. Take one from the list below." /><List title="Waiting for a volunteer" items={open} none="Every request has a volunteer. Check again soon." /><List title="Finished" items={mine.filter(c => !active(c))} /></div>;
  }
  const mine = newest.filter(c => c.userId === user.id), shelter = user.role === 'shelter';
  return <div className="wrap"><h1>{shelter ? 'My requests' : 'My orders'}</h1><p className="lead">{shelter ? 'A volunteer brings the food to you. Give them your code when it arrives.' : 'Show your code at the kitchen and pay in cash.'}</p>
    {!user.verified && <p className="empty">A moderator is checking your shelter. You can ask for food after that.</p>}
    {mine.length ? <><List title="Now" items={mine.filter(active)} none="Nothing open right now." /><List title="Before" items={mine.filter(c => !active(c))} /></> : <div className="empty"><p>{shelter ? 'You have not asked for any food yet.' : 'You have not bought anything yet.'}</p><Link className="btn" href="/">Find food</Link></div>}</div>;
}
export default function Page() { return <Only roles={['buyer', 'shelter', 'volunteer']}><My /></Only>; }
