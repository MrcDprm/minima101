import type { SceneState, Value } from '@root101/cekirdek';
import { RENK } from '@neuron101/cizim';
import { doldur } from '@/lib/bicim.ts';

// Dişli çarklar: birbirine geçen çarklar, dönme açıları adımlar arasında akarak değişir.
// Zincir kuralının benzetmesi: x çarkı dönünce u, u dönünce y döner; hızların oranı çarpılır.
export const SAHNE = { genislik: 560, yukseklik: 336 } as const;
export const DIS_BOYU = 7;
export const ETIKET_BOYU = 16;

const sayiOf = (v: Value | undefined, varsayilan = 0): number => (typeof v === 'number' ? v : varsayilan);
const yaziOf = (v: Value | undefined): string => (typeof v === 'string' ? v : '');

export interface Cark {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly aci: number;
  readonly vurgu: boolean;
  readonly ad: string;
  readonly sayac: string;
  readonly opak: number;
}

// Çark çizgisi: diş sayısı yarıçapla orantılı, dişler yamuk biçiminde.
export function carkYolu(r: number): string {
  const n = Math.max(8, Math.round((2 * Math.PI * r) / 16));
  const parcalar: string[] = [];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2 * Math.PI;
    const adim = (2 * Math.PI) / n;
    const noktalar: [number, number][] = [
      [r, a0],
      [r + DIS_BOYU, a0 + adim * 0.15],
      [r + DIS_BOYU, a0 + adim * 0.45],
      [r, a0 + adim * 0.6],
    ];
    for (const [rr, a] of noktalar) parcalar.push(`${parcalar.length ? 'L' : 'M'}${(rr * Math.cos(a)).toFixed(1)} ${(rr * Math.sin(a)).toFixed(1)}`);
  }
  return `${parcalar.join(' ')}Z`;
}

export function carkYerlesimi(frame: SceneState, etiketler: Readonly<Record<string, string>>, degerler: Readonly<Record<string, Value | undefined>>, dil: 'tr' | 'en') {
  const carklar: Cark[] = Object.entries(frame)
    .filter(([id]) => id.startsWith('cark-'))
    .map(([id, e]) => ({
      id,
      cx: sayiOf(e['cx']),
      cy: sayiOf(e['cy']),
      r: sayiOf(e['r'], 30),
      aci: sayiOf(e['aci']),
      vurgu: sayiOf(e['vurgu']) >= 0.5,
      ad: etiketler[yaziOf(e['ad'])] ?? '',
      sayac: yaziOf(e['sayac']) ? doldur(etiketler[yaziOf(e['sayac'])] ?? '', degerler, dil) : '',
      opak: sayiOf(e['opacity'], 1),
    }));
  return { carklar };
}

// Çarkın altındaki iki satırlık yazının kutusu: ad ve tur sayacı.
export function yaziKutusu(c: Cark) {
  const genislik = Math.max(c.ad.length, c.sayac.length) * ETIKET_BOYU * 0.62;
  return { x: c.cx - genislik / 2, y: c.cy + c.r + DIS_BOYU + 6, width: genislik, height: ETIKET_BOYU * 2.6 };
}

interface Props {
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  readonly degerler: Readonly<Record<string, Value | undefined>>;
  readonly dil: 'tr' | 'en';
}

export default function CarkSahnesi({ frame, baslik, etiketler, degerler, dil }: Props) {
  const { carklar } = carkYerlesimi(frame, etiketler, degerler, dil);
  return (
    <svg viewBox={`0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`} role="img" aria-label={baslik} className="cark-sahnesi">
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
      {carklar.map((c) => (
        <g key={c.id} opacity={c.opak}>
          <g transform={`translate(${c.cx.toFixed(1)} ${c.cy.toFixed(1)}) rotate(${c.aci.toFixed(2)})`}>
            <path d={carkYolu(c.r)} fill={c.vurgu ? RENK.toprak[2] : RENK.toprak[1]} stroke={RENK.murekkep} strokeWidth={1.8} strokeLinejoin="round" />
            <circle r={c.r * 0.28} fill={RENK.levha} stroke={RENK.murekkep} strokeWidth={1.6} />
            {/* Dönüşü gözle izlemek için tek bir kırmızı işaret çizgisi */}
            <line x1={c.r * 0.3} y1={0} x2={c.r - 3} y2={0} stroke={RENK.rota} strokeWidth={3} strokeLinecap="round" />
          </g>
          <text x={c.cx} y={c.cy + c.r + DIS_BOYU + 6 + ETIKET_BOYU} textAnchor="middle" className="cark-ad">
            {c.ad}
          </text>
          {c.sayac && (
            <text x={c.cx} y={c.cy + c.r + DIS_BOYU + 6 + ETIKET_BOYU * 2.2} textAnchor="middle" className="duzlem-etiketi">
              {c.sayac}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
