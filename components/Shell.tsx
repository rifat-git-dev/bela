'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import Corner from './Corner';
import { ROLES } from '@/lib/rules';
import { signOut, useBela } from '@/lib/store';
import type { Role } from '@/lib/types';

const FIND = ['/', 'Find food'], MAP = ['/map', 'Map'], THANKS = ['/donors', 'Top kitchens'];
const LINKS: Record<Role | 'guest', string[][]> = {
  guest: [FIND, MAP, THANKS],
  donor: [['/give', 'My kitchen'], ['/give/new', 'Share food'], THANKS],
  buyer: [FIND, MAP, ['/my', 'My orders']],
  shelter: [FIND, MAP, ['/my', 'My requests']],
  volunteer: [['/my', 'Deliveries'], MAP, THANKS],
  moderator: [['/desk', 'To do'], MAP, THANKS],
  super: [['/admin', 'Overview'], ['/desk', 'To do'], MAP, THANKS],
};

function flip() {
  const root = document.documentElement, next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next; localStorage.setItem('bela:theme', next);
}

export default function Shell({ children }: { children: ReactNode }) {
  const { user, toast } = useBela(), path = usePathname().replace(/(.)\/$/, '$1'), router = useRouter();
  return <>
    <header className="head">
      <Link className="logo" href="/" lang="bn" aria-label="Bela, home">বেলা</Link>
      <nav className="links" aria-label="Main">{LINKS[user?.role ?? 'guest'].map(([to, name]) => <Link key={to} href={to} aria-current={path === to ? 'page' : undefined}>{name}</Link>)}</nav>
      <div className="who">
        {user && <p><b>{user.name}</b><span>{ROLES[user.role].name}</span></p>}
        <button className="moon" onClick={flip} aria-label="Switch between light and dark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg></button>
        {user ? <button className="link" onClick={() => { signOut(); router.push('/signin'); }}>Sign out</button> : path !== '/signin' && <Link className="btn small" href="/signin">Sign in</Link>}
      </div>
    </header>
    <main>{children}</main>
    <Corner />
    <p className={`toast${toast ? ' on' : ''}`} role="status">{toast}</p>
  </>;
}
