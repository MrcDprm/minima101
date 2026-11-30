import type { SceneState, Value } from '@root101/cekirdek';
import { etiketYeri, icinde, okBasiYolu, okCizgisi, px, py, RENK, yayYolu, yMaxOf, type DuzlemOlcek } from '@neuron101/cizim';
import { doldur } from '@/lib/bicim.ts';
import type { DuzlemTanimi } from '@/lib/konu.ts';

// Sahne masadaki sahne alanının oranındadır; düzlem sahnenin neredeyse tamamını kaplar.
export const SAHNE = { genislik: 560, yukseklik: 336 } as const;
export const BOLGE = {
  duzlem: { x: 40, y: 20, genislik: 480, yukseklik: 296 },
} as const;
// Etiketler bu pencerenin içinde kalır.
export const PENCERE = { x: 0, y: 0, genislik: SAHNE.genislik, yukseklik: SAHNE.yukseklik } as const;
// Telefonda sahne küçüldüğü için etiketler büyük yazılır ki okunur boyda kalsın.
export const ETIKET_BOYU = 15;
export const ETIKET_BOYU_DAR = 21;

const RENKLER: Readonly<Record<string, string>> = {
  murekkep: RENK.murekkep,
  rota: RENK.rota,
  gol: RENK.gol,
  pirinc: RENK.pirinc,
  toprak: RENK.toprak[3],
};

export const olcekOf = (d: DuzlemTanimi): DuzlemOlcek => ({ ...d, alan: BOLGE.duzlem });

const sayi = (v: Value | undefined, varsayilan = 0): number => (typeof v === 'number' ? v : varsayilan);
const yazi = (v: Value | undefined): string => (typeof v === 'string' ? v : '');

export interface Etiket {
  readonly id: string;
  readonly metin: string;
  readonly x: number;
  readonly y: number;
  readonly hiza: 'start' | 'middle' | 'end';
  readonly boy: number;
}

// Etiket genişliğinin tahmini: italik etiket için karakter başına 0,62 em, bilerek geniş.
export const etiketGenisligi = (metin: string, boy = ETIKET_BOYU): number => metin.length * boy * 0.62;

// Etiket telefon penceresinden taşacaksa öteki tarafa döner ve okun ucunun biraz altına iner.
export function sigdir(e: Etiket): Etiket {
  const g = etiketGenisligi(e.metin, e.boy);
  const sol = e.hiza === 'start' ? e.x : e.hiza === 'end' ? e.x - g : e.x - g / 2;
  const sag = sol + g;
  const pencereSag = PENCERE.x + PENCERE.genislik - 4;
  const pencereSol = PENCERE.x + 4;
  let sonuc = e;
  if (e.hiza === 'middle') {
    // Ortalanmış yazı yalnızca yana kayar, böylece altındaki ya da üstündeki şeyin hizasında kalır.
    if (sag > pencereSag) sonuc = { ...e, x: e.x - (sag - pencereSag) };
    else if (sol < pencereSol) sonuc = { ...e, x: e.x + (pencereSol - sol) };
  } else if (sag > pencereSag) sonuc = { ...e, hiza: 'end', x: Math.min(e.x, pencereSag), y: e.y + 20 };
  else if (sol < pencereSol) sonuc = { ...e, hiza: 'start', x: Math.max(e.x, pencereSol), y: e.y + 20 };
  // Dikeyde de pencerenin içinde kalsın: alt kenarı geçen yukarı, üst kenarı geçen aşağı çekilir.
  const alt = PENCERE.y + PENCERE.yukseklik - 3 - e.boy * 0.3;
  const ust = PENCERE.y + 3 + e.boy;
  if (sonuc.y > alt) sonuc = { ...sonuc, y: alt };
  if (sonuc.y < ust) sonuc = { ...sonuc, y: ust };
  return sonuc;
}

// Etiketin kapladığı kutu; çakışma testi de aynı ölçüyü kullanır.
export function etiketKutusu(e: Etiket) {
  const genislik = etiketGenisligi(e.metin, e.boy);
  const x = e.hiza === 'start' ? e.x : e.hiza === 'end' ? e.x - genislik : e.x - genislik / 2;
  return { x, y: e.y - e.boy, width: genislik, height: e.boy * 1.3 };
}

const biniyor = (a: Etiket, b: Etiket) => {
  const [p, q] = [etiketKutusu(a), etiketKutusu(b)];
  return p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
};

// Kullanıcı parçaları istediği yere sürükleyebildiği için iki etiket aynı yere düşebilir, örneğin aynı yöne
// bakan iki okun ucunda. Sonra gelen etiket, öncekilere binmeyen en yakın yere, önce yukarı ya da aşağı,
// sonra yana kayar; pencerenin içinde kalır.
export function ayir(etiketler: readonly Etiket[]): Etiket[] {
  const yerlesen: Etiket[] = [];
  for (const e of etiketler) {
    const s = e.boy * 1.35;
    const adaylar = [[0, 0], [0, -s], [0, s], [0, -2 * s], [0, 2 * s], [-3 * e.boy, 0], [3 * e.boy, 0], [0, -3 * s], [0, 3 * s]] as const;
    const bos = adaylar
      .map(([dx, dy]) => sigdir({ ...e, x: e.x + dx, y: e.y + dy }))
      .find((a) => !yerlesen.some((b) => biniyor(a, b)));
    yerlesen.push(bos ?? e);
  }
  return yerlesen;
}

// Bir karedeki çizilecek her şeyin sahnedeki yeri. Sahne de çakışma testi de bunu kullanır.
export function duzlemYerlesimi(
  d: DuzlemTanimi,
  frame: SceneState,
  etiketler: Readonly<Record<string, string>>,
  degerler: Readonly<Record<string, Value | undefined>>,
  dil: 'tr' | 'en',
  dar = false,
) {
  const o = olcekOf(d);
  const boy = dar ? ETIKET_BOYU_DAR : ETIKET_BOYU;
  // Etiket ile ucu arasındaki boşluk da yazı boyuyla büyür.
  const aralik = boy + 1;
  const varliklar = Object.entries(frame);
  const tur = (on: string) => varliklar.filter(([id]) => id.startsWith(on));
  const etiketMetni = (anahtar: string) => (anahtar && etiketler[anahtar] ? doldur(etiketler[anahtar] ?? '', degerler, dil) : '');
  const etiketlerOut: Etiket[] = [];

  const oklar = tur('ok-').map(([id, e]) => {
    const [x0, y0, x1, y1] = [px(o, sayi(e['x0'])), py(o, sayi(e['y0'])), px(o, sayi(e['x'])), py(o, sayi(e['y']))];
    const metin = etiketMetni(yazi(e['etiket']));
    if (metin) etiketlerOut.push({ id, metin, boy, ...etiketYeri(x0, y0, x1, y1, aralik) });
    return { id, x0, y0, x1, y1, renk: RENKLER[yazi(e['renk'])] ?? RENK.murekkep, opak: sayi(e['opacity'], 1) };
  });
  const kesikler = tur('kesik-').map(([id, e]) => ({
    id,
    x1: px(o, sayi(e['x0'])),
    y1: py(o, sayi(e['y0'])),
    x2: px(o, sayi(e['x'])),
    y2: py(o, sayi(e['y'])),
    renk: RENKLER[yazi(e['renk'])] ?? RENK.soluk,
    opak: sayi(e['opacity'], 1),
  }));
  const noktalar = tur('nokta-').map(([id, e]) => {
    const x = px(o, sayi(e['x']));
    const y = py(o, sayi(e['y']));
    const metin = etiketMetni(yazi(e['etiket']));
    // Etiket noktanın sağ üstünde; yer: 'alt' ise sağ altında.
    const alt = yazi(e['yer']) === 'alt';
    if (metin) etiketlerOut.push({ id, metin, boy, x: x + 10, y: alt ? y + boy * 1.9 : y - 10, hiza: 'start' });
    return { id, x, y, renk: RENKLER[yazi(e['renk'])] ?? RENK.rota, opak: sayi(e['opacity'], 1) };
  });
  const cokgenler = tur('cokgen-').map(([id, e]) => {
    const n = sayi(e['n']);
    const noktalar = Array.from({ length: n }, (_, i) => `${px(o, sayi(e[`x${i}`])).toFixed(1)},${py(o, sayi(e[`y${i}`])).toFixed(1)}`);
    return { id, noktalar: noktalar.join(' '), renk: RENKLER[yazi(e['renk'])] ?? RENK.toprak[2], opak: sayi(e['opacity'], 1) };
  });
  const yaylar = tur('yay-').map(([id, e]) => {
    const cx = px(o, sayi(e['x']));
    const cy = py(o, sayi(e['y']));
    const r = sayi(e['r'], 30);
    const a0 = sayi(e['a0']);
    const a1 = sayi(e['a1']);
    const metin = etiketMetni(yazi(e['etiket']));
    // ters: 1 ise etiket yayın karşı tarafına, başlangıç noktasının öbür yanına yazılır.
    const orta = (a0 + a1) / 2 + (sayi(e['ters']) === 1 ? Math.PI : 0);
    if (metin) {
      etiketlerOut.push({ id, metin, boy, x: cx + (r + 14) * Math.cos(orta), y: cy - (r + 14) * Math.sin(orta) + 5, hiza: Math.cos(orta) >= 0 ? 'start' : 'end' });
    }
    return { id, yol: yayYolu(cx, cy, r, a0, a1), opak: sayi(e['opacity'], 1) };
  });

  // Eş yükselti elipsleri: kayıp yüzeyinin haritası. Dıştan içe doğru toprak tonu koyulaşır, dip en koyudur.
  const elipsler = tur('elips-').map(([id, e]) => ({
    id,
    cx: px(o, sayi(e['x'])),
    cy: py(o, sayi(e['y'])),
    rx: sayi(e['rx']) * (o.alan.genislik / (o.xMax - o.xMin)),
    ry: sayi(e['ry']) * (o.alan.genislik / (o.xMax - o.xMin)),
    ton: sayi(e['ton']),
    opak: sayi(e['opacity'], 1),
  }));
  // Serbest yazılar: bir alanın ya da bölgenin adı, verilen noktaya ortalanır.
  for (const [id, e] of tur('yazi-')) {
    const metin = etiketMetni(yazi(e['etiket']));
    if (metin) etiketlerOut.push({ id, metin, boy, x: px(o, sayi(e['x'])), y: py(o, sayi(e['y'])) + boy * 0.35, hiza: 'middle' });
  }

  return { o, oklar, kesikler, noktalar, cokgenler, yaylar, elipsler, etiketler: ayir(etiketlerOut.map(sigdir)) };
}

interface Props {
  readonly duzlem: DuzlemTanimi;
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  readonly degerler: Readonly<Record<string, Value | undefined>>;
  readonly dil: 'tr' | 'en';
  readonly dar?: boolean;
}

// Vektör düzlemi: eksenler, oklar, kesik yardımcı çizgiler, çokgenler, açı yayları ve etiketler.
// Arkada ızgara yoktur; yalnızca eksenler ve birim çentikleri çizilir.
export default function DuzlemSahnesi({ duzlem, frame, baslik, etiketler, degerler, dil, dar = false }: Props) {
  const y = duzlemYerlesimi(duzlem, frame, etiketler, degerler, dil, dar);
  const { o } = y;
  const yUst = yMaxOf(o);
  const x0 = px(o, 0);
  const y0 = py(o, 0);
  const centikler: number[] = [];
  for (let k = Math.ceil(o.xMin); k <= Math.floor(o.xMax); k++) if (k !== 0) centikler.push(k);
  const dikCentikler: number[] = [];
  for (let k = Math.ceil(o.yMin); k <= Math.floor(yUst); k++) if (k !== 0) dikCentikler.push(k);
  const gorunum = `0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`;

  return (
    <svg viewBox={gorunum} role="img" aria-label={baslik} className="duzlem-sahnesi">
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
      {y.elipsler.map((e) => (
        <ellipse
          key={e.id}
          cx={e.cx}
          cy={e.cy}
          rx={e.rx}
          ry={e.ry}
          fill={RENK.toprak[Math.min(RENK.toprak.length - 1, Math.max(0, Math.round(e.ton)))]}
          stroke={RENK.murekkep}
          strokeWidth={1}
          strokeOpacity={0.6}
          opacity={e.opak}
        />
      ))}
      {duzlem.eksenler !== false && (
        <g>
      {icinde(o, 0, o.yMin) && (
        <line x1={x0} y1={o.alan.y} x2={x0} y2={o.alan.y + o.alan.yukseklik} stroke={RENK.murekkep} strokeWidth={1.4} />
      )}
      {icinde(o, o.xMin, 0) && (
        <line x1={o.alan.x} y1={y0} x2={o.alan.x + o.alan.genislik} y2={y0} stroke={RENK.murekkep} strokeWidth={1.4} />
      )}
      {centikler.map((k) => (
        <line key={`x${k}`} x1={px(o, k)} y1={y0 - 4} x2={px(o, k)} y2={y0 + 4} stroke={RENK.murekkep} strokeWidth={1.2} />
      ))}
      {dikCentikler.map((k) => (
        <line key={`y${k}`} x1={x0 - 4} y1={py(o, k)} x2={x0 + 4} y2={py(o, k)} stroke={RENK.murekkep} strokeWidth={1.2} />
      ))}
      {etiketler['x'] && (
        <text x={o.alan.x + o.alan.genislik} y={y0 + 22} textAnchor="end" className="sahne-etiketi">
          {etiketler['x']}
        </text>
      )}
      {etiketler['y'] && (
        <text x={x0 + 10} y={o.alan.y + 12} className="sahne-etiketi">
          {etiketler['y']}
        </text>
      )}
        </g>
      )}
      {y.cokgenler.map((c) => (
        <polygon key={c.id} points={c.noktalar} fill={c.renk} fillOpacity={0.55} stroke={RENK.murekkep} strokeWidth={1.6} opacity={c.opak} />
      ))}
      {y.kesikler.map((k) => (
        <line key={k.id} x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} stroke={k.renk} strokeWidth={1.6} strokeDasharray="6 5" opacity={k.opak} />
      ))}
      {y.yaylar.map((a) => (
        <path key={a.id} d={a.yol} fill="none" stroke={RENK.rota} strokeWidth={2} opacity={a.opak} />
      ))}
      {y.oklar.map((a) => {
        const c = okCizgisi(a.x0, a.y0, a.x1, a.y1, 13);
        return (
          <g key={a.id} opacity={a.opak}>
            <line x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} stroke={a.renk} strokeWidth={3} strokeLinecap="round" />
            {c.uzunluk > 2 && <path d={okBasiYolu(a.x0, a.y0, a.x1, a.y1)} fill={a.renk} />}
          </g>
        );
      })}
      {y.noktalar.map((n) => (
        <circle key={n.id} cx={n.x} cy={n.y} r={5.5} fill={n.renk} stroke={RENK.murekkep} strokeWidth={1.5} opacity={n.opak} />
      ))}
      {y.etiketler.map((e) => (
        <text key={e.id} x={e.x} y={e.y} textAnchor={e.hiza} className={dar ? 'duzlem-etiketi buyuk' : 'duzlem-etiketi'}>
          {e.metin}
        </text>
      ))}
    </svg>
  );
}
