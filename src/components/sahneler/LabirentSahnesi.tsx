import type { SceneState, Value } from '@root101/cekirdek';
import type { MouseEvent } from 'react';
import { RENK } from '@minima101/cizim';
import { HARITALAR } from '@/lib/arama.ts';
import { doldur } from '@/lib/bicim.ts';
import type { LabirentSayisi } from '@/lib/konu.ts';
import type { SecimBilgisi } from '@/lib/secim.ts';
import type { UiMetni } from '@/i18n/ui.ts';

// Labirent: duvarlar mürekkep blokları, çamur toprak tonu. Açılan hücreler toprakla dolar, sınırdaki hücrelerde
// göl mavisi bir halka durur, bulunan yol kırmızı bir rota çizgisidir. Arkada çizgi ya da kare deseni yoktur.
export const SAHNE = { genislik: 560, yukseklik: 336 } as const;
export const HUCRE = 40;
export const KOK = { x: 40, y: 36 } as const;

const sayiOf = (v: Value | undefined, varsayilan = 0): number => (typeof v === 'number' ? v : varsayilan);
const yaziOf = (v: Value | undefined): string => (typeof v === 'string' ? v : '');

interface Props {
  readonly frame: SceneState;
  readonly baslik: string;
  readonly dar?: boolean;
  // Seçili hücre "satır,sütun" biçiminde. Hücreye tıklanınca bilgisi sağdaki kartta açılır, sahnenin üstünü örtmez.
  readonly secim?: string | null;
  readonly onSec?: ((id: string | null) => void) | undefined;
}

// Seçili hücrenin kartta görünen bilgisi: türü, aramadaki durumu ve konunun sayısı.
export function labirentSecimi(frame: SceneState, secim: string, sayi: LabirentSayisi, ui: UiMetni, dil: 'tr' | 'en'): SecimBilgisi | null {
  const [r, c] = secim.split(',').map(Number);
  if (r === undefined || c === undefined || !Number.isInteger(r) || !Number.isInteger(c)) return null;
  const no = Math.round(sayiOf(frame['harita']?.['no'], 1));
  const harita = HARITALAR[no - 1] ?? HARITALAR[0] ?? [];
  const ch = harita[r]?.[c];
  if (ch === undefined) return null;
  const m = ui.labirent;
  const baslik = doldur(m.hucre, { r: r + 1, c: c + 1 }, dil);
  if (ch === '#') return { baslik, satirlar: [m.duvar] };
  const satirlar: string[] = [ch === 'S' ? m.baslangic : ch === 'G' ? m.hedef : ch === '~' ? m.camur : m.duz];
  const e = frame[`c-${r}-${c}`];
  const d = yaziOf(e?.['d']);
  if (d === 'acik' || d === 'sinir' || d === 'ziyaret' || d === 'yol') satirlar.push(m[d]);
  const n = Math.round(sayiOf(e?.['n'], -1));
  if (sayi && n >= 0) satirlar.push(doldur(m[sayi], { n }, dil));
  return { baslik, satirlar };
}

export default function LabirentSahnesi({ frame, baslik, dar = false, secim = null, onSec }: Props) {
  const no = Math.round(sayiOf(frame['harita']?.['no'], 1));
  const harita = HARITALAR[no - 1] ?? HARITALAR[0] ?? [];
  const x = (c: number) => KOK.x + c * HUCRE;
  const y = (r: number) => KOK.y + r * HUCRE;
  const merkez = (r: number, c: number) => [x(c) + HUCRE / 2, y(r) + HUCRE / 2] as const;
  const rota = yaziOf(frame['rota']?.['s'])
    .split(' ')
    .filter(Boolean)
    .map((p) => p.split(',').map(Number) as [number, number]);
  const simdi = frame['simdi'];
  const [secR, secC] = secim ? secim.split(',').map(Number) : [];

  // Tıklanan noktanın SVG koordinatından hücreyi bulur; aynı hücreye ikinci tıklama seçimi kaldırır.
  function tikla(e: MouseEvent<SVGSVGElement>) {
    if (!onSec) return;
    const svg = e.currentTarget;
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const c = Math.floor((p.x - KOK.x) / HUCRE);
    const r = Math.floor((p.y - KOK.y) / HUCRE);
    const icinde = r >= 0 && r < harita.length && c >= 0 && c < (harita[0]?.length ?? 0);
    const id = icinde ? `${r},${c}` : null;
    onSec(id === secim ? null : id);
  }

  return (
    <svg
      viewBox={`0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`}
      role="img"
      aria-label={baslik}
      className={onSec ? 'labirent-sahnesi secilebilir' : 'labirent-sahnesi'}
      onClick={tikla}
    >
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
      <rect
        x={KOK.x - 3}
        y={KOK.y - 3}
        width={HUCRE * 12 + 6}
        height={HUCRE * harita.length + 6}
        rx={6}
        fill="none"
        stroke={RENK.murekkep}
        strokeWidth={2}
      />
      {harita.map((satir, r) =>
        [...satir].map((ch, c) => {
          const anahtar = `${r}-${c}`;
          if (ch === '#') {
            return <rect key={anahtar} x={x(c) + 1} y={y(r) + 1} width={HUCRE - 2} height={HUCRE - 2} rx={4} fill={RENK.murekkep} />;
          }
          const e = frame[`c-${r}-${c}`];
          const d = yaziOf(e?.['d']);
          const n = Math.round(sayiOf(e?.['n'], -1));
          const dolu = d === 'ziyaret' || d === 'yol';
          return (
            <g key={anahtar}>
              {ch === '~' && <rect x={x(c) + 1} y={y(r) + 1} width={HUCRE - 2} height={HUCRE - 2} rx={4} fill={RENK.toprak[3]} fillOpacity={0.55} />}
              {dolu && <rect x={x(c) + 3} y={y(r) + 3} width={HUCRE - 6} height={HUCRE - 6} rx={4} fill={RENK.toprak[1]} fillOpacity={0.9} />}
              {/* Telefonda sayı hücrenin ortasına büyük yazılır; sınır halkası bu yüzden hücre kenarına çizilir. */}
              {d === 'sinir' &&
                (dar ? (
                  <rect x={x(c) + 3} y={y(r) + 3} width={HUCRE - 6} height={HUCRE - 6} rx={6} fill="none" stroke={RENK.gol} strokeWidth={4} />
                ) : (
                  <circle cx={x(c) + HUCRE / 2} cy={y(r) + HUCRE / 2} r={8} fill="none" stroke={RENK.gol} strokeWidth={2.5} />
                ))}
              {n >= 0 && ch !== 'S' && ch !== 'G' && (
                <text
                  x={dar ? x(c) + HUCRE / 2 : x(c) + HUCRE - 5}
                  y={dar ? y(r) + HUCRE / 2 + 7 : y(r) + HUCRE - 6}
                  textAnchor={dar ? 'middle' : 'end'}
                  className={dar ? 'labirent-sayi dar' : 'labirent-sayi'}
                >
                  {n}
                </text>
              )}
            </g>
          );
        }),
      )}
      {rota.length > 1 && (
        <polyline
          points={rota.map(([r, c]) => merkez(r, c).join(',')).join(' ')}
          fill="none"
          stroke={RENK.rota}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {simdi && (
        <rect
          x={x(sayiOf(simdi['c'])) + 2}
          y={y(sayiOf(simdi['r'])) + 2}
          width={HUCRE - 4}
          height={HUCRE - 4}
          rx={5}
          fill="none"
          stroke={RENK.rota}
          strokeWidth={3}
        />
      )}
      {secR !== undefined && secC !== undefined && Number.isInteger(secR) && Number.isInteger(secC) && (
        <rect
          x={x(secC) - 1}
          y={y(secR) - 1}
          width={HUCRE + 2}
          height={HUCRE + 2}
          rx={6}
          fill="none"
          stroke={RENK.gol}
          strokeWidth={3}
          strokeDasharray="6 4"
          className="labirent-secim"
        />
      )}
      {harita.map((satir, r) =>
        [...satir].map((ch, c) => {
          const [cx, cy] = merkez(r, c);
          if (ch === 'S') {
            return (
              <g key={`s-${r}-${c}`}>
                <circle cx={cx} cy={cy} r={12} fill={RENK.pirinc} stroke={RENK.murekkep} strokeWidth={2} />
                <text x={cx} y={cy + 5} textAnchor="middle" className="labirent-harf">
                  S
                </text>
              </g>
            );
          }
          if (ch === 'G') {
            return (
              <g key={`g-${r}-${c}`}>
                <line x1={cx - 6} y1={cy + 14} x2={cx - 6} y2={cy - 14} stroke={RENK.murekkep} strokeWidth={2} />
                <path d={`M${cx - 6} ${cy - 14} L${cx + 12} ${cy - 8} L${cx - 6} ${cy - 2}Z`} fill={RENK.rota} stroke={RENK.murekkep} strokeWidth={1.5} />
              </g>
            );
          }
          return null;
        }),
      )}
      {/* Ajan konusunda o anki hücrede, S ve bayrağın da üstünde, ajanın baktığı yönü gösteren üçgen */}
      {simdi && typeof simdi['yon'] === 'number' && (
        <path
          d="M0 -11 L9 7 L-9 7Z"
          transform={`translate(${merkez(sayiOf(simdi['r']), sayiOf(simdi['c'])).join(' ')}) rotate(${sayiOf(simdi['yon']) * 90})`}
          fill={RENK.rota}
          stroke={RENK.murekkep}
          strokeWidth={1.5}
          className="labirent-ajan"
        />
      )}
    </svg>
  );
}
