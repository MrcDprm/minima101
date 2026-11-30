import type { SceneState, Value } from '@root101/cekirdek';
import { RENK } from '@neuron101/cizim';
import { DAL, SONSUZ, YAPRAK } from '@/lib/oyun-agaci.ts';

// Oyun ağacı: kökte yukarı bakan üçgen MAX, altında aşağı bakan üçgen MIN düğümleri, en altta kare yapraklar.
// Okunan düğümler toprakla dolar, seçilen yol kırmızıdır, budanan yapraklar kesik çizgiyle solar ve
// kenarlarında makas izi gibi bir çarpı durur. Alfa ve beta değerleri MIN düğümünün solunda yazar.
export const SAHNE = { genislik: 560, yukseklik: 336 } as const;
export const KOK = { x: 310, y: 54 } as const;
export const MIN_Y = 154;
export const MIN_X = [170, 310, 450] as const;
export const YAPRAK_Y = 266;
export const YAPRAK_ARA = 46;
export const YAPRAK_BOY = { w: 38, h: 34 } as const;
export const UCGEN = { yari: 26, ust: 22, alt: 18 } as const;
// Martian Mono 12 pikselde bir karakter yaklaşık 8 piksel tutar. Telefonda sahne yarıya yakın küçüldüğü için
// yazılar 17 piksel olur ve alfa ile beta iki satıra bölünür; tek satırda komşu düğüme binerdi.
export const AB_KARAKTER = 8;
export const AB_BOY = 14;
export const DAR_KARAKTER = 11.5;
export const DAR_SATIR = 19;

const sayiOf = (v: Value | undefined, varsayilan = 0): number => (typeof v === 'number' ? v : varsayilan);
const yaziOf = (v: Value | undefined): string => (typeof v === 'string' ? v : '');
const sonsuzMu = (v: number) => Math.abs(v) >= SONSUZ;
const goster = (v: number) => (v >= SONSUZ ? '∞' : v <= -SONSUZ ? '−∞' : String(v));

export const yaprakX = (y: number) => (MIN_X[Math.floor(y / DAL)] ?? 0) + ((y % DAL) - 1) * YAPRAK_ARA;

export function abYazisi(a: number, b: number): string {
  return `α=${goster(a)} β=${goster(b)}`;
}

// Alfa-beta etiketinin kutusu: MIN düğümünün solunda, sağa yaslı.
export function abKutusu(i: number, a: number, b: number, dar = false) {
  const sag = (MIN_X[i] ?? 0) - UCGEN.yari - 8;
  if (dar) {
    const w = Math.max(`α=${goster(a)}`.length, `β=${goster(b)}`.length) * DAR_KARAKTER;
    return { x: sag - w, y: MIN_Y - DAR_SATIR, w, h: DAR_SATIR * 2 };
  }
  const w = abYazisi(a, b).length * AB_KARAKTER;
  return { x: sag - w, y: MIN_Y - AB_BOY / 2 - 2, w, h: AB_BOY };
}

// Sol kenardaki MAX ve MIN yazılarının kutusu.
export const katmanKutusu = (y: number, dar = false) => ({ x: 14, y: y - (dar ? 12 : 8), w: dar ? 44 : 30, h: dar ? 18 : 14 });

interface Stil {
  readonly fill: string;
  readonly stroke: string;
  readonly sw: number;
  readonly dash?: string;
  readonly op: number;
}

function stilOf(d: string): Stil {
  if (d === 'secili') return { fill: RENK.toprak[1], stroke: RENK.rota, sw: 3, op: 1 };
  if (d === 'okundu') return { fill: RENK.toprak[0], stroke: RENK.murekkep, sw: 1.8, op: 1 };
  if (d === 'budandi') return { fill: RENK.levha, stroke: RENK.soluk, sw: 1.5, dash: '5 4', op: 0.55 };
  return { fill: RENK.levha, stroke: RENK.soluk, sw: 1.5, op: 1 };
}

function Kenar({ x1, y1, x2, y2, d }: { x1: number; y1: number; x2: number; y2: number; d: string }) {
  const s = stilOf(d);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g opacity={d === 'budandi' ? 0.8 : 1}>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={d === 'secili' ? RENK.rota : d === 'bos' ? RENK.soluk : RENK.murekkep}
        strokeWidth={d === 'secili' ? 3.5 : 1.6}
        strokeDasharray={s.dash}
      />
      {d === 'budandi' && (
        <path d={`M${mx - 7} ${my - 7} L${mx + 7} ${my + 7} M${mx + 7} ${my - 7} L${mx - 7} ${my + 7}`} stroke={RENK.rota} strokeWidth={2.5} strokeLinecap="round" />
      )}
    </g>
  );
}

interface Props {
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  readonly dar?: boolean;
}

export default function AgacSahnesi({ frame, baslik, etiketler, dar = false }: Props) {
  const ek = dar ? ' dar' : '';
  const kok = frame['kok'];
  const kokStil = stilOf(yaziOf(kok?.['d']));
  const kokV = sayiOf(kok?.['v'], -SONSUZ);
  const ust = { x: KOK.x, y: KOK.y };

  return (
    <svg viewBox={`0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`} role="img" aria-label={baslik} className="agac-sahnesi">
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
      <text x={14} y={KOK.y + (dar ? 6 : 5)} className={`agac-katman${ek}`}>
        {etiketler['max'] ?? 'MAX'}
      </text>
      <text x={14} y={MIN_Y + (dar ? 6 : 5)} className={`agac-katman${ek}`}>
        {etiketler['min'] ?? 'MIN'}
      </text>

      {MIN_X.map((mx, i) => (
        <Kenar key={`km-${i}`} x1={ust.x} y1={ust.y + UCGEN.alt} x2={mx} y2={MIN_Y - UCGEN.alt} d={yaziOf(frame[`km-${i}`]?.['d']) || 'bos'} />
      ))}
      {Array.from({ length: YAPRAK }, (_, y) => (
        <Kenar
          key={`ky-${y}`}
          x1={MIN_X[Math.floor(y / DAL)] ?? 0}
          y1={MIN_Y + UCGEN.ust}
          x2={yaprakX(y)}
          y2={YAPRAK_Y - YAPRAK_BOY.h / 2}
          d={yaziOf(frame[`ky-${y}`]?.['d']) || 'bos'}
        />
      ))}

      <path
        d={`M${ust.x} ${ust.y - UCGEN.ust} L${ust.x + UCGEN.yari} ${ust.y + UCGEN.alt} L${ust.x - UCGEN.yari} ${ust.y + UCGEN.alt}Z`}
        fill={kokStil.fill}
        stroke={kokStil.stroke}
        strokeWidth={kokStil.sw}
        strokeLinejoin="round"
      />
      <text x={ust.x} y={ust.y + (dar ? 14 : 12)} textAnchor="middle" className={`agac-deger${ek}`}>
        {sonsuzMu(kokV) ? '?' : kokV}
      </text>

      {MIN_X.map((mx, i) => {
        const m = frame[`m-${i}`];
        const st = stilOf(yaziOf(m?.['d']));
        const v = sayiOf(m?.['v'], -SONSUZ);
        const ab = frame[`ab-${i}`];
        const kutu = ab ? abKutusu(i, sayiOf(ab['a']), sayiOf(ab['b']), dar) : null;
        return (
          <g key={`m-${i}`}>
            <path
              d={`M${mx - UCGEN.yari} ${MIN_Y - UCGEN.alt} L${mx + UCGEN.yari} ${MIN_Y - UCGEN.alt} L${mx} ${MIN_Y + UCGEN.ust}Z`}
              fill={st.fill}
              stroke={st.stroke}
              strokeWidth={st.sw}
              strokeLinejoin="round"
            />
            <text x={mx} y={MIN_Y + (dar ? 4 : 2)} textAnchor="middle" className={`agac-deger${ek}`}>
              {sonsuzMu(v) ? '?' : v}
            </text>
            {ab && kutu && !dar && (
              <text x={kutu.x + kutu.w} y={MIN_Y + 4} textAnchor="end" className="agac-ab">
                {abYazisi(sayiOf(ab['a']), sayiOf(ab['b']))}
              </text>
            )}
            {ab && kutu && dar && (
              <text x={kutu.x + kutu.w} y={MIN_Y - 4} textAnchor="end" className="agac-ab dar">
                <tspan x={kutu.x + kutu.w}>α={goster(sayiOf(ab['a']))}</tspan>
                <tspan x={kutu.x + kutu.w} dy={DAR_SATIR}>
                  β={goster(sayiOf(ab['b']))}
                </tspan>
              </text>
            )}
          </g>
        );
      })}

      {Array.from({ length: YAPRAK }, (_, y) => {
        const e = frame[`y-${y}`];
        const d = yaziOf(e?.['d']) || 'bos';
        const st = stilOf(d);
        const x = yaprakX(y);
        const gizli = sayiOf(e?.['g']) === 1;
        return (
          <g key={`y-${y}`} opacity={st.op}>
            <rect
              x={x - YAPRAK_BOY.w / 2}
              y={YAPRAK_Y - YAPRAK_BOY.h / 2}
              width={YAPRAK_BOY.w}
              height={YAPRAK_BOY.h}
              rx={5}
              fill={st.fill}
              stroke={st.stroke}
              strokeWidth={st.sw}
              strokeDasharray={st.dash}
            />
            <text x={x} y={YAPRAK_Y + (dar ? 8 : 6)} textAnchor="middle" className={`agac-deger${ek}`}>
              {gizli ? '?' : sayiOf(e?.['v'])}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
