import type { StatePatch, Step } from '@root101/cekirdek';
import type { Girdi, Uretim } from './konu.ts';
import { tohumluUretec } from './rastgele.ts';

// İki katlı oyun ağacı: kökte MAX oynar, altında üç MIN düğümü, her birinin altında üç yaprak.
// Yapraklar oyun sonundaki puanlardır. Tohum 0 kitaptaki örnek ağaçtır; diğer tohumlar 1 ile 20 arası
// puanları tohumlu üreteçle çeker, defter aynı üreteçle aynı ağacı kurar.
export const DAL = 3;
export const YAPRAK = DAL * DAL;
export const KITAP_AGACI: readonly number[] = [3, 12, 8, 2, 4, 6, 14, 5, 2];

// Ağaç sahnesinde sonsuz yerine kullanılan sınır; JSON'a dönüşürken sonsuz kaybolmasın diye.
export const SONSUZ = 999;

export function yapraklar(tohum: number): number[] {
  const t = Math.round(tohum);
  if (t === 0) return [...KITAP_AGACI];
  const u = tohumluUretec(t);
  return Array.from({ length: YAPRAK }, () => u.tamsayi(1, 20));
}

const dalOf = (agac: readonly number[], i: number) => agac.slice(i * DAL, i * DAL + DAL);

export interface MinimaxSonucu {
  readonly minler: number[];
  readonly kok: number;
  // Kökün seçtiği dal ve o dalda MIN'in seçtiği yaprak, eşitlikte ilk olan.
  readonly hamle: number;
  readonly yaprak: number;
}

export function minimax(agac: readonly number[]): MinimaxSonucu {
  const minler = Array.from({ length: DAL }, (_, i) => Math.min(...dalOf(agac, i)));
  const kok = Math.max(...minler);
  const hamle = minler.indexOf(kok);
  const yaprak = hamle * DAL + dalOf(agac, hamle).indexOf(kok);
  return { minler, kok, hamle, yaprak };
}

export interface AlfaBetaDali {
  readonly alfa: number;
  readonly beta: number;
  readonly deger: number;
  // Bu dalda okunan ve budanan yaprakların sırası
  readonly okunan: number[];
  readonly budanan: number[];
}

export interface AlfaBetaSonucu {
  readonly dallar: AlfaBetaDali[];
  readonly kok: number;
  readonly hamle: number;
  readonly okunan: number;
}

// Alfa: MAX'in şimdiye kadar garantilediği en iyi puan. Beta: MIN'in garantilediği en kötü puan.
// Bir MIN düğümünde beta alfaya inince ya da altına düşünce kalan yapraklar kökün seçimini değiştiremez.
export function alfaBeta(agac: readonly number[]): AlfaBetaSonucu {
  let alfa = -Infinity;
  let hamle = 0;
  const dallar: AlfaBetaDali[] = [];
  for (let i = 0; i < DAL; i++) {
    let beta = Infinity;
    const okunan: number[] = [];
    const budanan: number[] = [];
    for (let j = 0; j < DAL; j++) {
      const y = i * DAL + j;
      if (beta <= alfa) {
        budanan.push(y);
        continue;
      }
      okunan.push(y);
      beta = Math.min(beta, agac[y] ?? 0);
    }
    dallar.push({ alfa, beta, deger: beta, okunan, budanan });
    if (beta > alfa) {
      alfa = beta;
      hamle = i;
    }
  }
  return { dallar, kok: alfa, hamle, okunan: dallar.reduce((t, d) => t + d.okunan.length, 0) };
}

const sinirli = (v: number) => (v === Infinity ? SONSUZ : v === -Infinity ? -SONSUZ : v);
const yazi = (v: number) => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : String(v));

type Durum = 'bos' | 'okundu' | 'secili' | 'budandi';

// Sahnenin varlıkları: kök, üç MIN düğümü, dokuz yaprak, kenarlar ve alfa-beta etiketleri.
function agacYamasi(
  agac: readonly number[],
  o: {
    kok?: number | null;
    minler?: readonly (number | null)[];
    yaprak?: (i: number) => Durum;
    gizli?: (i: number) => boolean;
    kokKenari?: (i: number) => Durum;
    secKok?: boolean;
    ab?: readonly ({ alfa: number; beta: number } | null)[];
  },
): StatePatch {
  const p: Record<string, Record<string, string | number> | null> = {
    kok: { v: o.kok ?? -SONSUZ, d: o.kok === null || o.kok === undefined ? 'bos' : o.secKok ? 'secili' : 'okundu' },
  };
  for (let i = 0; i < DAL; i++) {
    const m = o.minler?.[i];
    const kd = o.kokKenari?.(i) ?? 'bos';
    p[`m-${i}`] = { v: m ?? -SONSUZ, d: m === null || m === undefined ? 'bos' : kd === 'secili' ? 'secili' : kd === 'budandi' ? 'budandi' : 'okundu' };
    p[`km-${i}`] = { d: kd };
    const ab = o.ab?.[i];
    p[`ab-${i}`] = ab ? { a: sinirli(ab.alfa), b: sinirli(ab.beta) } : null;
  }
  for (let y = 0; y < YAPRAK; y++) {
    const d = o.yaprak?.(y) ?? 'bos';
    p[`y-${y}`] = { v: agac[y] ?? 0, d, g: o.gizli?.(y) ? 1 : 0 };
    p[`ky-${y}`] = { d };
  }
  return p as StatePatch;
}

const tohumOf = (girdi: Readonly<Record<string, number>>) => Math.min(20, Math.max(0, Math.round(girdi['tohum'] ?? 0)));

// Yaprakların puanları da girdidir: y0 … y8, sahnede yaprağa tıklanıp değiştirilir. Hazır ağaç girdisi, yani
// tohum, değişince bütün yapraklar o ağaçtan yeniden dolar. Verilmeyen yaprak, örneğin defterin yalnızca tohum
// verdiği örneklerde, tohumun ağacından gelir.
export const yaprakGirdisi = (i: number) => `y${i}`;

export function agacOf(girdi: Readonly<Record<string, number>>): number[] {
  return yapraklar(tohumOf(girdi)).map((v, i) => Math.round(girdi[yaprakGirdisi(i)] ?? v));
}

export const agacGirdileri = (): Girdi[] => [
  { id: 'tohum', min: 0, max: 20, adim: 1, varsayilan: 0 },
  ...KITAP_AGACI.map((v, i) => ({ id: yaprakGirdisi(i), min: 0, max: 20, adim: 1, varsayilan: v })),
];

export function agacUyarla(eski: Readonly<Record<string, number>>, yeni: Readonly<Record<string, number>>): Record<string, number> {
  if (yeni['tohum'] === eski['tohum']) return { ...yeni };
  return { ...yeni, ...Object.fromEntries(yapraklar(tohumOf(yeni)).map((v, i) => [yaprakGirdisi(i), v])) };
}

export function minimaxUret(girdi: Readonly<Record<string, number>>): Uretim {
  const agac = agacOf(girdi);
  const s = minimax(agac);
  const hesap = (m: (number | null)[], kok: number | null, dal = 0) => ({
    hesap: { m1: m[0] === null ? '?' : String(m[0]), m2: m[1] === null ? '?' : String(m[1]), m3: m[2] === null ? '?' : String(m[2]), kok: kok === null ? '?' : String(kok), dal, deger: m[dal - 1] ?? 0 },
  });
  const steps: Step[] = [{ id: 'agac', duration: 500, patch: { ...agacYamasi(agac, {}), ...hesap([null, null, null], null) } }];
  const minler: (number | null)[] = [null, null, null];
  for (let i = 0; i < DAL; i++) {
    minler[i] = s.minler[i] ?? 0;
    const sec = i * DAL + dalOf(agac, i).indexOf(s.minler[i] ?? 0);
    steps.push({
      id: `min@${i + 1}`,
      duration: 700,
      patch: {
        ...agacYamasi(agac, {
          minler,
          yaprak: (y) => (y === sec ? 'secili' : Math.floor(y / DAL) <= i ? 'okundu' : 'bos'),
        }),
        ...hesap([...minler], null, i + 1),
        deger: { [`m${i + 1}`]: s.minler[i] ?? 0 },
      },
    });
  }
  const secilenler = s.minler.map((m, i) => i * DAL + dalOf(agac, i).indexOf(m));
  steps.push(
    {
      id: 'max',
      duration: 800,
      patch: {
        ...agacYamasi(agac, {
          kok: s.kok,
          minler: s.minler,
          yaprak: (y) => (secilenler.includes(y) ? 'secili' : 'okundu'),
          kokKenari: (i) => (i === s.hamle ? 'secili' : 'okundu'),
        }),
        ...hesap(s.minler, s.kok, s.hamle + 1),
        deger: { kok: s.kok },
      },
    },
    {
      id: 'hamle',
      duration: 800,
      patch: agacYamasi(agac, {
        kok: s.kok,
        secKok: true,
        minler: s.minler,
        yaprak: (y) => (y === s.yaprak ? 'secili' : 'okundu'),
        kokKenari: (i) => (i === s.hamle ? 'secili' : 'okundu'),
      }),
    },
    { id: 'ozet', duration: 500 },
  );
  return { timeline: { initial: { deger: {} }, steps } };
}

// Defterle karşılaştırma: üç MIN değeri, kökün değeri ve seçilen dal.
export function minimaxOzeti(agac: readonly number[]): number[] {
  const s = minimax(agac);
  return [...s.minler, s.kok, s.hamle + 1];
}

export function alfaBetaUret(girdi: Readonly<Record<string, number>>): Uretim {
  const agac = agacOf(girdi);
  const s = alfaBeta(agac);
  const okunanlar = new Set<number>();
  const budananlar = new Set<number>();
  const minler: (number | null)[] = [null, null, null];
  const ab: ({ alfa: number; beta: number } | null)[] = [null, null, null];
  const hesap = (dal: number, d: AlfaBetaDali | null, kokAlfa: number) => ({
    hesap: {
      dal,
      alfa: yazi(d?.alfa ?? -Infinity),
      beta: yazi(d?.beta ?? Infinity),
      deger: d ? yazi(d.deger) : '?',
      kokAlfa: yazi(kokAlfa),
      budanan: d?.budanan.length ?? 0,
      okunan: okunanlar.size,
      kok: s.kok,
    },
  });
  const durum = (): Pick<Parameters<typeof agacYamasi>[1], 'yaprak' | 'gizli'> => ({
    yaprak: (y) => (budananlar.has(y) ? 'budandi' : okunanlar.has(y) ? 'okundu' : 'bos'),
    gizli: (y) => !okunanlar.has(y),
  });
  const steps: Step[] = [
    { id: 'agac', duration: 500, patch: { ...agacYamasi(agac, { gizli: () => true }), ...hesap(0, null, -Infinity) } },
    {
      id: 'pencere',
      duration: 600,
      patch: { ...agacYamasi(agac, { gizli: () => true, ab: [{ alfa: -Infinity, beta: Infinity }, null, null] }), ...hesap(1, null, -Infinity) },
    },
  ];
  let kokAlfa = -Infinity;
  s.dallar.forEach((d, i) => {
    for (const y of d.okunan) okunanlar.add(y);
    for (const y of d.budanan) budananlar.add(y);
    minler[i] = d.deger;
    ab[i] = { alfa: d.alfa, beta: d.beta };
    kokAlfa = Math.max(kokAlfa, d.deger);
    steps.push({
      id: `${d.budanan.length > 0 ? 'buda' : 'dal'}@${i + 1}`,
      duration: 800,
      patch: {
        ...agacYamasi(agac, {
          ...durum(),
          minler,
          ab: [...ab],
          kokKenari: (k) => (k <= i ? 'okundu' : 'bos'),
        }),
        ...hesap(i + 1, d, kokAlfa),
        deger: { alfa: kokAlfa, okunan: okunanlar.size },
      },
    });
  });
  steps.push(
    {
      id: 'kok',
      duration: 800,
      patch: {
        ...agacYamasi(agac, {
          ...durum(),
          kok: s.kok,
          secKok: true,
          minler,
          ab: [...ab],
          kokKenari: (k) => (k === s.hamle ? 'secili' : 'okundu'),
        }),
        ...hesap(s.hamle + 1, s.dallar[s.hamle] ?? null, s.kok),
      },
    },
    { id: 'ozet', duration: 500 },
  );
  return { timeline: { initial: { deger: {} }, steps } };
}

// Defterle karşılaştırma: kökün değeri, okunan yaprak sayısı ve budanan yaprak sayısı.
export function alfaBetaOzeti(agac: readonly number[]): number[] {
  const s = alfaBeta(agac);
  return [s.kok, s.okunan, YAPRAK - s.okunan];
}
