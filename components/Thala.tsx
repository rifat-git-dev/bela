'use client';
import { Dish } from './Bits';
import { HOUR, MIN, hands, stageOf, tiny } from '@/lib/rules';
import { useBela } from '@/lib/store';
import type { Food } from '@/lib/types';
import { digits, own, tr } from '@/lib/lang';

const TURN = 6 * HOUR;
/** The plate is a six-hour clock. A bowl sits at the time its food must be eaten, and the spoon is the hand. */
export default function Thala({ foods, chosen, onChoose }: { foods: Food[]; chosen?: string; onChoose: (id: string) => void }) {
  const { db, now } = useBela(), start = Math.floor(now / (30 * MIN)) * 30 * MIN - 30 * MIN, angle = (t: number) => (t - start) / TURN * 360;
  const at = (t: number, r: number) => { const a = angle(t) * Math.PI / 180; return { left: `${(50 + Math.sin(a) * r).toFixed(3)}%`, top: `${(50 - Math.cos(a) * r).toFixed(3)}%` }; };
  /* Two rings: a bowl moves to the inner ring when the outer one is full at that time. */
  const outer: number[] = [], inner: number[] = [], free = (ring: number[], a: number, gap: number) => ring.every(b => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) >= gap; });
  const bowls = foods.flatMap(f => { const a = angle(f.safeAt); if (a < 0 || a > 345) return []; if (free(outer, a, 25)) { outer.push(a); return [{ f, r: 31 }]; } if (free(inner, a, 56)) { inner.push(a); return [{ f, r: 17 }]; } return []; });
  const hours = Array.from({ length: 7 }, (_, i) => Math.ceil(start / HOUR) * HOUR + i * HOUR).filter(t => t < start + TURN);
  return <div className="cloth"><div className="thala" role="group" aria-label={tr('Food available now, placed by the time it must be eaten')}>
    {hours.map(t => <span className="hour" key={t} style={at(t, 45.3)}>{digits(new Date(t).getHours() % 12 || 12)}</span>)}
    {db && bowls.map(({ f, r }) => { const s = stageOf(db, f, now), tag = s === 'gone' ? tr('All taken') : s === 'over' ? tr('Time up') : tiny(f.safeAt - now);
      return <button key={f.id} className="bowl" data-s={s} style={at(f.safeAt, r)} aria-pressed={f.id === chosen} aria-label={`${own(f.name)}, ${tag}`} onClick={() => onChoose(f.id)}><Dish art={f.art} /><span className="tag">{tag}</span></button>; })}
    {now > 0 && <><svg className="spoon" viewBox="0 0 60 300" aria-hidden="true" style={{ transform: `rotate(${angle(now).toFixed(2)}deg)` }}><defs><linearGradient id="steel"><stop stopColor="#7f8a90" /><stop offset=".35" stopColor="#fff" /><stop offset=".6" stopColor="#c3cbcf" /><stop offset="1" stopColor="#6f7a80" /></linearGradient></defs><path d="M26 300L24 120Q23 92 14 74Q2 50 8 26Q15 2 30 2T52 26Q58 50 46 74Q37 92 36 120L34 300Z" fill="url(#steel)" /><path d="M30 12Q43 14 45 34Q46 56 30 74Q14 56 15 34Q17 14 30 12Z" fill="#949fa5" /><path d="M22 28Q26 17 35 20" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" /></svg>
      <div className="nowdisc" aria-hidden="true">{hands(now)}</div></>}
  </div></div>;
}
