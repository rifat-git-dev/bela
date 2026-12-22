'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { MIN, clock } from '@/lib/rules';
import { setAhead, startOver, useBela } from '@/lib/store';
import { tr } from '@/lib/lang';

const MAX = 280;

/** A small steel plate used as a clock face, with the spoon as the minute hand. */
function Face({ now }: { now: number }) {
  const d = new Date(now), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60;
  return <svg className="face" viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="48" fill="#b3bcc1" /><circle r="45" fill="#f4f6f7" /><circle r="35" fill="#dde3e6" />
    {[0, 90, 180, 270].map(a => <rect key={a} x="-2" y="-43.5" width="4" height="7" rx="2" fill="#5a646a" transform={`rotate(${a})`} />)}
    <rect x="-3" y="-21" width="6" height="24" rx="3" fill="#33060f" transform={`rotate(${h * 30})`} />
    <g transform={`rotate(${m * 6})`}><rect x="-1.8" y="-24" width="3.6" height="26" rx="1.8" fill="#c5203d" /><ellipse cy="-28" rx="5.6" ry="8.5" fill="#c5203d" /></g><circle r="5" fill="#33060f" />
  </svg>;
}

/** Demo tool: pops open from the corner and moves time forward, so a whole evening can be shown in a minute. */
export default function ClockPop({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const { db, now, ahead } = useBela(), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), run = useRef<ReturnType<typeof setInterval>>(undefined), router = useRouter();
  const min = Math.round(ahead / MIN);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (matchMedia('(max-width: 960px)').matches && !box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  useEffect(() => () => clearInterval(run.current), []);

  /* Jumps sweep instead of cutting, so people can follow the spoon to the next bowl. */
  const sweep = (to: number) => {
    clearInterval(run.current);
    const from = min, goal = Math.max(0, Math.min(MAX, to)), t0 = Date.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900;
    run.current = setInterval(() => { const p = ms ? Math.min(1, (Date.now() - t0) / ms) : 1; setAhead((from + (goal - from) * (1 - (1 - p) ** 3)) * MIN); if (p === 1) clearInterval(run.current); }, 33);
  };
  if (!db) return null;
  const later = min >= 60 ? tr('{h}h {m}m', { h: Math.floor(min / 60), m: min % 60 }) : tr('{n} min', { n: min });
  return <div className="clockpop" ref={box}>
    {open && <div className="bubble" id="clock-bubble" role="group" aria-label={tr('Move the clock')}>
      <div className="bubble-top"><Face now={now} /><p><b className="num">{clock(now)}</b><span>{min ? tr('{time} from now', { time: later }) : tr('Right now')}</span></p><button className="close" onClick={() => { setOpen(false); button.current?.focus(); }} aria-label={tr('Close')}>×</button></div>
      <input type="range" min={0} max={MAX} step={1} value={min} onChange={e => { clearInterval(run.current); setAhead(+e.target.value * MIN); }} aria-label={tr('Move the clock')} aria-valuetext={clock(now)} />
      <div className="jumps"><button onClick={() => sweep(min + 30)} disabled={min >= MAX}>{tr('+30 min')}</button><button onClick={() => sweep(min + 60)} disabled={min >= MAX}>{tr('+1 hour')}</button><button onClick={() => sweep(0)} disabled={!min}>{tr('Now')}</button></div>
      <p className="note">{tr('Demo with sample data.')} <button onClick={() => { if (confirm(tr('Clear everything you did in this demo and start again?'))) { clearInterval(run.current); startOver(); setOpen(false); router.push('/'); } }}>{tr('Start over')}</button></p>
    </div>}
    <button ref={button} className={`clockbtn${min ? ' moved' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="clock-bubble" aria-label={tr('Move the clock. It shows {time}', { time: clock(now) })}><Face now={now} /><span className="num">{clock(now)}</span></button>
  </div>;
}
