'use client';
import { useEffect, useRef, useState } from 'react';
import Chat, { newTalks, unread } from './Chat';
import ClockPop from './ClockPop';
import { useBela } from '@/lib/store';
import { digits, tr } from '@/lib/lang';

/** The two pop-ups share one corner, so only one is open at a time. */
export default function Corner() {
  const { db, user, seen } = useBela(), [open, setOpen] = useState<'chat' | 'clock' | null>(null), button = useRef<HTMLButtonElement>(null);
  const shut = () => { setOpen(null); setTimeout(() => button.current?.focus()); };
  useEffect(() => {
    if (open !== 'chat') return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') shut(); };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [open]);
  if (!db) return null;
  const n = unread(db.posts, seen, user?.id) + newTalks(db, seen, user?.id);
  return <div className={`corner${open === 'chat' ? ' talking' : ''}`}>
    <ClockPop open={open === 'clock'} setOpen={o => setOpen(o ? 'clock' : null)} />
    {open === 'chat' && <Chat close={shut} />}
    <button ref={button} className="chatbtn" onClick={() => setOpen(open === 'chat' ? null : 'chat')} aria-expanded={open === 'chat'} aria-controls="chat-box" aria-label={tr('Adda, the community chat') + (n ? `. ${tr('{n} new', { n })}` : '')}>
      <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 20Q5 7 20 7T35 20 20 33Q17 33 14.500 32.400L7 37 8.500 29.500Q5 26 5 20Z" fill="#fff" /><path d="M38.500 18.500Q44 21.500 44 28 44 32.500 41 35.600L42 42 35.500 38.800Q24.500 41 20 35.800 36 35 38.500 18.500Z" fill="#fff" opacity=".72" /><circle cx="13" cy="20" r="2.500" fill="#c5203d" /><circle cx="20" cy="20" r="2.500" fill="#c5203d" /><circle cx="27" cy="20" r="2.500" fill="#c5203d" /></svg><span>{tr('Adda')}</span>{n > 0 && open !== 'chat' && <i>{digits(n)}</i>}</button>
  </div>;
}
