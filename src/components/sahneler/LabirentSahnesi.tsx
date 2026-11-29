import type { SceneState, Value } from '@root101/cekirdek';
import { RENK } from '@minima101/cizim';
import { HARITALAR } from '@/lib/arama.ts';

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
}

export default function LabirentSahnesi({ frame, baslik, dar = false }: Props) {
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

  return (
    <svg viewBox={`0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`} role="img" aria-label={baslik} className="labirent-sahnesi">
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
    </svg>
  );
}
