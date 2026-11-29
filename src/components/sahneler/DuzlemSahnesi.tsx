import type { SceneState, Value } from '@root101/cekirdek';
import { etiketYeri, icinde, okBasiYolu, okCizgisi, px, py, RENK, yayYolu, yMaxOf, type DuzlemOlcek } from '@minima101/cizim';
import { doldur } from '@/lib/bicim.ts';
import type { DuzlemTanimi } from '@/lib/konu.ts';

export const SAHNE = { genislik: 880, yukseklik: 320 } as const;
export const BOLGE = {
  baslik: { x: 20, y: 14, genislik: 520, yukseklik: 30 },
  duzlem: { x: 220, y: 52, genislik: 440, yukseklik: 256 },
} as const;
// Telefonda görünen pencere: düzlemin kendisi ve etiketleri için biraz pay.
export const DAR_PENCERE = { x: 196, y: 40, genislik: 488, yukseklik: 280 } as const;
export const ETIKET_BOYU = 15;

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
}

// Etiket genişliğinin tahmini: italik etiket için karakter başına 0,62 em, bilerek geniş.
export const etiketGenisligi = (metin: string): number => metin.length * ETIKET_BOYU * 0.62;

// Etiket telefon penceresinden taşacaksa öteki tarafa döner ve okun ucunun biraz altına iner.
function sigdir(e: Etiket): Etiket {
  const g = etiketGenisligi(e.metin);
  const sol = e.hiza === 'start' ? e.x : e.hiza === 'end' ? e.x - g : e.x - g / 2;
  const sag = sol + g;
  const pencereSag = DAR_PENCERE.x + DAR_PENCERE.genislik - 4;
  const pencereSol = DAR_PENCERE.x + 4;
  let sonuc = e;
  if (sag > pencereSag) sonuc = { ...e, hiza: 'end', x: Math.min(e.x, pencereSag), y: e.y + 20 };
  else if (sol < pencereSol) sonuc = { ...e, hiza: 'start', x: Math.max(e.x, pencereSol), y: e.y + 20 };
  // Dikeyde de pencerenin içinde kalsın: alt kenarı geçen yukarı, üst kenarı geçen aşağı çekilir.
  const alt = DAR_PENCERE.y + DAR_PENCERE.yukseklik - 3 - ETIKET_BOYU * 0.3;
  const ust = DAR_PENCERE.y + 3 + ETIKET_BOYU;
  if (sonuc.y > alt) sonuc = { ...sonuc, y: alt };
  if (sonuc.y < ust) sonuc = { ...sonuc, y: ust };
  return sonuc;
}

// Bir karedeki çizilecek her şeyin sahnedeki yeri. Sahne de çakışma testi de bunu kullanır.
export function duzlemYerlesimi(
  d: DuzlemTanimi,
  frame: SceneState,
  etiketler: Readonly<Record<string, string>>,
  degerler: Readonly<Record<string, Value | undefined>>,
  dil: 'tr' | 'en',
) {
  const o = olcekOf(d);
  const varliklar = Object.entries(frame);
  const tur = (on: string) => varliklar.filter(([id]) => id.startsWith(on));
  const etiketMetni = (anahtar: string) => (anahtar && etiketler[anahtar] ? doldur(etiketler[anahtar] ?? '', degerler, dil) : '');
  const etiketlerOut: Etiket[] = [];

  const oklar = tur('ok-').map(([id, e]) => {
    const [x0, y0, x1, y1] = [px(o, sayi(e['x0'])), py(o, sayi(e['y0'])), px(o, sayi(e['x'])), py(o, sayi(e['y']))];
    const metin = etiketMetni(yazi(e['etiket']));
    if (metin) etiketlerOut.push({ id, metin, ...etiketYeri(x0, y0, x1, y1) });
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
    if (metin) etiketlerOut.push({ id, metin, x: x + 10, y: alt ? y + 28 : y - 10, hiza: 'start' });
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
      etiketlerOut.push({ id, metin, x: cx + (r + 14) * Math.cos(orta), y: cy - (r + 14) * Math.sin(orta) + 5, hiza: Math.cos(orta) >= 0 ? 'start' : 'end' });
    }
    return { id, yol: yayYolu(cx, cy, r, a0, a1), opak: sayi(e['opacity'], 1) };
  });

  return { o, oklar, kesikler, noktalar, cokgenler, yaylar, etiketler: etiketlerOut.map(sigdir) };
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
  const y = duzlemYerlesimi(duzlem, frame, etiketler, degerler, dil);
  const { o } = y;
  const yUst = yMaxOf(o);
  const x0 = px(o, 0);
  const y0 = py(o, 0);
  const centikler: number[] = [];
  for (let k = Math.ceil(o.xMin); k <= Math.floor(o.xMax); k++) if (k !== 0) centikler.push(k);
  const dikCentikler: number[] = [];
  for (let k = Math.ceil(o.yMin); k <= Math.floor(yUst); k++) if (k !== 0) dikCentikler.push(k);
  const gorunum = dar
    ? `${DAR_PENCERE.x} ${DAR_PENCERE.y} ${DAR_PENCERE.genislik} ${DAR_PENCERE.yukseklik}`
    : `0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`;

  return (
    <svg viewBox={gorunum} role="img" aria-label={baslik} className="duzlem-sahnesi">
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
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
        <text key={e.id} x={e.x} y={e.y} textAnchor={e.hiza} className="duzlem-etiketi">
          {e.metin}
        </text>
      ))}
      {!dar && (
        <text x={BOLGE.baslik.x} y={BOLGE.baslik.y + 22} className="sahne-basligi">
          {baslik}
        </text>
      )}
    </svg>
  );
}
