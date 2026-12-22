'use client';
import { BadgeTag, Vessel } from '@/components/Bits';
import { BADGES, givenBy, meals } from '@/lib/rules';
import { useBela } from '@/lib/store';
import { digits, own, tr } from '@/lib/lang';

export default function Donors() {
  const { db, user, lang } = useBela();
  const list = db ? db.users.filter(u => u.role === 'donor' && !u.suspended).map(u => ({ u, n: givenBy(db, u) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n) : [];
  return <div className="wrap"><h1>{tr('The kitchens that gift the most')}</h1><p className="lead">{tr('Every gifted meal that reaches a shelter counts toward a bigger pot. Meals that are sold do not count.')}</p>
    <ol className="ladder">{BADGES.map((b, i) => <li key={b.id}><Vessel id={b.id} size={62 + i * 24} /><b>{tr(b.name)}</b>{lang === 'en' && <> <span lang="bn">{b.bn}</span></>}<p>{tr(b.means)}<br />{meals(b.at)}</p></li>)}</ol>
    <h2>{tr('So far')}</h2><ol className="rows" style={{ marginTop: 12 }}>{list.map(({ u, n }, i) => <li className="rank" key={u.id}><span className="num">{digits(i + 1)}</span><span><h3>{own(u.name)}{u.id === user?.id && ` (${tr('you')})`}</h3><span className="soft">{own(u.area)}</span></span><BadgeTag given={n} /><b className="num">{meals(n)}</b></li>)}</ol></div>;
}
