import type { Metadata, Viewport } from 'next';
import { Anek_Bangla } from 'next/font/google';
import type { ReactNode } from 'react';
import Shell from '@/components/Shell';
import './globals.css';

const anek = Anek_Bangla({ subsets: ['latin', 'bengali'], axes: ['wdth'], variable: '--font-anek', display: 'swap' });

export const metadata: Metadata = {
  description: 'Bela helps kitchens gift or sell extra food while it is still safe to eat.',
  appleWebApp: { capable: true, title: 'Bela', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#c5203d', viewportFit: 'cover' };

/* Sets the theme and language before the first paint so the page never flashes. */
const theme = `try{var r=document.documentElement;if(localStorage.getItem('bela:lang')==='bn'){r.lang='bn';r.dataset.wait='';setTimeout(function(){delete r.dataset.wait},3000)}var t=localStorage.getItem('bela:theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={anek.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
