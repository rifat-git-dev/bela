/* Food seen from above and pots seen from the side, drawn in code so no photos are needed. */
import type { Art } from './types';

type Draw = (x: number, y: number, a: number) => string;

function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function foodArt(kind: Art): string {
  const r = rng(kind.length * 97 + kind.charCodeAt(1)), pick = (a: string[]) => a[Math.floor(r() * a.length)];
  const spot = (max = 38) => { const a = r() * 6.283, d = Math.sqrt(r()) * max; return [Math.cos(a) * d, Math.sin(a) * d]; };
  const many = (n: number, fn: Draw, max?: number) => Array.from({ length: n }, () => { const [x, y] = spot(max); return fn(+x.toFixed(1), +y.toFixed(1), Math.floor(r() * 180)); }).join('');
  const base = (c: string, d: string) => `<circle r="43" fill="${d}"/><circle r="41" cy="-1" fill="${c}"/>`;
  const grain = (cs: string[]): Draw => (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="1.35" fill="${pick(cs)}" transform="rotate(${a} ${x} ${y})"/>`;
  const chilli: Draw = (x, y, a) => `<path d="M-11 0Q0-6 11 1Q0-1-11 0Z" fill="#3f8f2f" transform="translate(${x} ${y}) rotate(${a})"/><circle r="1.6" fill="#2b6420" cx="0" cy="0" transform="translate(${x} ${y}) rotate(${a}) translate(-11 0)"/>`;
  const leaf: Draw = (x, y, a) => `<path d="M0-3.4Q3-1 0 3.4Q-3 1 0-3.4Z" fill="${pick(['#4d9a35', '#2f7a2a'])}" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const meat = (x: number, y: number, a: number, s = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-12-3Q-9-11 1-10Q13-9 12 1Q11 10 0 9Q-13 9-12-3Z" fill="#5c2410"/><path d="M-10-4Q-7-9 1-8Q10-7 9 0Q8 6 0 6Q-11 6-10-4Z" fill="#8c3f1c"/><path d="M-6-4Q-1-7 5-4" stroke="#c4743c" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  const onion: Draw = (x, y, a) => `<path d="M-5 0Q0-5 5 1" stroke="#7a3410" stroke-width="1.7" fill="none" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${a})"/>`;
  switch (kind) {
    case 'biryani': return base('#e8a63c', '#b56f1c') + many(260, grain(['#fff3d3', '#f9d98a', '#f3b648', '#ef9a2c', '#fff8e6'])) + meat(-14, -8, 20, 1.15) + meat(15, 6, 100, 1.05) + meat(-6, 20, -30, .9) + many(16, onion, 34) + `<ellipse cx="14" cy="-20" rx="9" ry="7.5" fill="#f3dca0" transform="rotate(25 14 -20)"/><ellipse cx="13" cy="-21" rx="6" ry="4.5" fill="#fbedc4" transform="rotate(25 14 -20)"/>` + chilli(-22, 12, 60) + many(9, leaf, 34);
    case 'khichuri': return base('#dba02a', '#a87212') + many(210, grain(['#f6cf62', '#eebb3d', '#fbe39a', '#d9942a'])) + many(50, (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${pick(['#c77d17', '#f7da7c'])}"/>`) + `<ellipse cx="-9" cy="-6" rx="13" ry="10.5" fill="#fffdf4" transform="rotate(-20 -9 -6)"/><circle cx="-9" cy="-6" r="6.2" fill="#f49a1a"/><ellipse cx="14" cy="11" rx="12" ry="9.5" fill="#fffdf4" transform="rotate(30 14 11)"/><circle cx="14" cy="11" r="5.7" fill="#f49a1a"/>` + chilli(16, -18, -20) + many(10, leaf, 35);
    case 'polao': return base('#f1e8cd', '#c4b78f') + many(300, grain(['#fffdf4', '#f7efd6', '#ebdfba', '#ffffff'])) + many(18, (x, y) => `<circle cx="${x}" cy="${y}" r="2.7" fill="#6cae3a"/><circle cx="${x - .8}" cy="${y - .8}" r="1" fill="#a6d872"/>`, 34) + many(9, onion, 32);
    case 'dal': return base('#e3a51c', '#a8700c') + `<path d="M-30-8Q-10-28 14-18T30 10Q12 28-12 22T-22-2" fill="none" stroke="#f3c44c" stroke-width="7" stroke-linecap="round" opacity=".7"/><path d="M-14-2Q0-12 12-2T2 12" fill="none" stroke="#c98510" stroke-width="4" stroke-linecap="round" opacity=".6"/>` + many(26, (x, y) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#f8da80"/>`) + chilli(-12, 13, 15) + `<path d="M-12 0Q0-7 13 1Q0 0-12 0Z" fill="#b8231a" transform="translate(12 -12) rotate(35)"/>` + many(20, leaf, 33);
    case 'roast': return base('#a5481a', '#6d2a0c') + many(26, (x, y) => `<circle cx="${x}" cy="${y}" r="${(1.5 + r() * 2.5).toFixed(1)}" fill="#c96a26" opacity=".7"/>`) + [[-13, -10, -35], [14, 2, 65], [-6, 20, 170]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M8-2L24-3Q28-6 28-1Q31 3 26 3L8 4Z" fill="#f3e3c4"/><path d="M12-5Q6-14-5-12Q-17-9-15 2Q-12 13 0 11Q9 9 13 4Z" fill="#7a2f0e"/><path d="M8-5Q3-11-5-9Q-13-7-12 1Q-9 8-1 7Q6 5 9 1Z" fill="#c2641f"/><path d="M-8-4Q-3-8 3-6" stroke="#f0a75a" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`).join('') + many(8, (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2" fill="#f7e2b4" transform="rotate(${a} ${x} ${y})"/>`, 32);
    case 'paratha': return `<circle r="42" fill="#d8dde0"/>` + [[-7, 5, -28], [8, 2, 22], [0, -5, 80]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-27 18Q-31 12-3-24Q1-28 6-23L28 15Q30 21 23 22Q-2 26-27 18Z" fill="#b87a30"/><path d="M-25 15Q-28 11-3-24Q1-28 5-23L26 13Q28 18 22 19Q-2 23-25 15Z" fill="#eebf6e"/><path d="M-14 9Q0-2 1-14M4-12Q8 4 17 12M-6 14Q3 8 8 15" stroke="#c98a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="-5" cy="3" r="3.4" fill="#a9662a" opacity=".65"/><circle cx="10" cy="9" r="2.8" fill="#a9662a" opacity=".6"/><circle cx="1" cy="-10" r="2.2" fill="#a9662a" opacity=".6"/></g>`).join('');
    case 'sweets': return base('#efe3b6', '#bfa95f') + [[-17, -14], [7, -21], [25, -3], [2, 2], [-22, 11], [-4, 25], [19, 19]].map(([x, y]) => `<circle cx="${x + 1}" cy="${y + 2.5}" r="11.5" fill="#c9b36c" opacity=".7"/><circle cx="${x}" cy="${y}" r="11.3" fill="#fffef8"/><path d="M${x - 8} ${y + 4}A9 9 0 0 0 ${x + 8} ${y + 4}" stroke="#e8dfc3" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x - 3.5}" cy="${y - 4}" r="2.4" fill="#fff"/>`).join('');
    default: return base('#b98a2c', '#7e5a14') + many(17, (x, y, a) => `<rect x="-6" y="-4" width="12" height="8" rx="2.5" fill="${pick(['#ee7a23', '#f0c463', '#f3dfa0', '#ee7a23'])}" transform="translate(${x} ${y}) rotate(${a})"/>`, 33) + many(12, (x, y, a) => `<rect x="-9" y="-1.9" width="18" height="3.8" rx="1.9" fill="#4c9434" transform="translate(${x} ${y}) rotate(${a})"/>`, 32) + [[-12, 10], [14, -14], [10, 18]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="8" fill="#f6efd8"/><circle cx="-4" cy="-3" r="4" fill="#fffaf0"/><circle cx="4" cy="-3" r="4" fill="#fdf5e2"/><circle cy="3.5" r="4" fill="#fffaf0"/></g>`).join('') + many(10, leaf, 34);
  }
}

const SHADE: Record<Art, string> = { biryani: '#e8a63c', khichuri: '#dba02a', polao: '#f4ecd2', dal: '#e3a51c', roast: '#a5481a', paratha: '#eebf6e', sweets: '#fffaf0', sabji: '#b98a2c' };

/* A cut-away dekchi. The page moves the .fill group to show how much is left. */
export function potArt(key: string, art: Art): string {
  const r = rng(key.length * 31 + key.charCodeAt(0)), id = 'p' + key.replace(/\W/g, ''), specks = Array.from({ length: 150 }, () => { const x = 36 + r() * 128, y = 88 + r() * 98, a = Math.floor(r() * 180);
    if (art === 'sweets') return r() < .42 ? `<circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="#d9cb98" stroke-width="2"/>` : '';
    if (art === 'dal') return `<circle cx="${x}" cy="${y}" r="2.2" fill="${r() < .5 ? '#f6d376' : '#c4830f'}"/>`;
    if (art === 'sabji') return r() < .5 ? `<rect x="${x}" y="${y}" width="15" height="9" rx="3" fill="${['#ee7a23', '#4c9434', '#f3dfa0'][Math.floor(r() * 3)]}" transform="rotate(${a} ${x} ${y})"/>` : '';
    if (art === 'roast') return r() < .3 ? `<ellipse cx="${x}" cy="${y}" rx="15" ry="11" fill="${r() < .5 ? '#c2641f' : '#7a2f0e'}" transform="rotate(${a} ${x} ${y})"/>` : '';
    if (art === 'paratha') return '';
    const meat = art === 'biryani' && r() < .1; return meat ? `<ellipse cx="${x}" cy="${y}" rx="12" ry="8" fill="#7c3516" transform="rotate(${a} ${x} ${y})"/>` : `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="2" fill="${art === 'polao' ? ['#fff', '#e4d8b2', '#fffdf2'][Math.floor(r() * 3)] : ['#fff3d3', '#f3c25a', '#c97f1f'][Math.floor(r() * 3)]}" transform="rotate(${a} ${x} ${y})"/>`; }).join('')
    + (art === 'paratha' ? Array.from({ length: 9 }, (_, i) => `<path d="M34 ${98 + i * 11}Q100 ${90 + i * 11 + r() * 8} 166 ${98 + i * 11}" stroke="${i % 2 ? '#b87a30' : '#d39a4a'}" stroke-width="3" fill="none"/>`).join('') : '');
  return `<defs><linearGradient id="g${id}"><stop stop-color="#7c868b"/><stop offset=".16" stop-color="#eef1f2"/><stop offset=".36" stop-color="#b4bdc1"/><stop offset=".62" stop-color="#f4f6f7"/><stop offset=".84" stop-color="#a1abb0"/><stop offset="1" stop-color="#6c767b"/></linearGradient>
    <clipPath id="c${id}"><path d="M34 80H166Q174 128 163 164Q155 188 128 189H72Q45 188 37 164Q26 128 34 80Z"/></clipPath></defs>
    <path class="steam" d="M66 52Q54 38 66 24T64-6"/><path class="steam" d="M100 50Q88 34 100 18T98-14"/><path class="steam" d="M134 52Q122 38 134 24T132-6"/>
    <path d="M22 66H178V78Q190 130 174 172Q164 206 128 208H72Q36 206 26 172Q10 130 22 78Z" fill="url(#g${id})"/>
    <g clip-path="url(#c${id})"><rect x="20" y="78" width="160" height="115" fill="#39424a"/><g class="fill"><path d="M20 90Q60 82 100 88T180 88V300H20Z" fill="${SHADE[art]}"/>${specks}</g><path d="M34 80H166V90H34Z" fill="#000" opacity=".22"/></g>
    <path d="M34 80H166Q174 128 163 164Q155 188 128 189H72Q45 188 37 164Q26 128 34 80Z" fill="none" stroke="#59636a" stroke-width="3"/>
    <path d="M10 58H190Q196 58 196 64T190 71H10Q4 71 4 64T10 58Z" fill="url(#g${id})" stroke="#6c767b" stroke-width="1.5"/>`;
}
