import type { StatePatch, Step } from '@root101/cekirdek';
import type { Uretim } from './konu.ts';

// Harita boyama: Avustralya'nın yedi bölgesi, komşu bölgeler aynı renge boyanamaz.
// Geri izleme bölgeleri verilen sırayla dener, her bölgeye ilk uyan rengi verir; hiçbir renk uymazsa
// bir önceki bölgeye dönüp onun bir sonraki rengini dener. Sıra 1 kötü bir sıradır ve geri dönüş gerektirir;
// sıra 2 en çok komşusu olan bölgeden başlar.
export const BOLGELER = ['WA', 'NT', 'SA', 'Q', 'NSW', 'V', 'T'] as const;
export type Bolge = (typeof BOLGELER)[number];

export const KOMSULAR: readonly (readonly [Bolge, Bolge])[] = [
  ['WA', 'NT'],
  ['WA', 'SA'],
  ['NT', 'SA'],
  ['NT', 'Q'],
  ['SA', 'Q'],
  ['SA', 'NSW'],
  ['SA', 'V'],
  ['Q', 'NSW'],
  ['NSW', 'V'],
];

export const SIRALAR: readonly (readonly Bolge[])[] = [
  ['WA', 'NSW', 'NT', 'Q', 'SA', 'V', 'T'],
  ['SA', 'NT', 'Q', 'NSW', 'WA', 'V', 'T'],
];

export type Olay =
  | { readonly tur: 'ata'; readonly bolge: Bolge; readonly renk: number }
  | { readonly tur: 'geri'; readonly bolge: Bolge }
  | { readonly tur: 'tukendi'; readonly bolge: Bolge };

export const komsuMu = (a: Bolge, b: Bolge) => KOMSULAR.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function geriIzle(renkSayisi: number, sira: readonly Bolge[]): { olaylar: Olay[]; atama: Partial<Record<Bolge, number>> | null } {
  const olaylar: Olay[] = [];
  const atama: Partial<Record<Bolge, number>> = {};
  const uyar = (b: Bolge, r: number) => BOLGELER.every((k) => k === b || atama[k] !== r || !komsuMu(b, k));
  const dene = (i: number): boolean => {
    const b = sira[i];
    if (b === undefined) return true;
    for (let r = 0; r < renkSayisi; r++) {
      if (!uyar(b, r)) continue;
      atama[b] = r;
      olaylar.push({ tur: 'ata', bolge: b, renk: r });
      if (dene(i + 1)) return true;
      delete atama[b];
      olaylar.push({ tur: 'geri', bolge: b });
    }
    olaylar.push({ tur: 'tukendi', bolge: b });
    return false;
  };
  const bulundu = dene(0);
  return { olaylar, atama: bulundu ? { ...atama } : null };
}

const GRUP = 6;

const girdiOf = (g: Readonly<Record<string, number>>) => ({
  renk: Math.min(4, Math.max(2, Math.round(g['renk'] ?? 3))),
  sira: Math.min(SIRALAR.length, Math.max(1, Math.round(g['sira'] ?? 1))),
});

// Bir olay dizisinin sonundaki atamayı ve sayıları çıkarır.
function oynat(olaylar: readonly Olay[]) {
  const atama: Partial<Record<Bolge, number>> = {};
  let ataSayisi = 0;
  let geriSayisi = 0;
  for (const o of olaylar) {
    if (o.tur === 'ata') {
      atama[o.bolge] = o.renk;
      ataSayisi++;
    } else if (o.tur === 'geri') {
      delete atama[o.bolge];
      geriSayisi++;
    }
  }
  return { atama, ataSayisi, geriSayisi };
}

function yama(sira: readonly Bolge[], atama: Partial<Record<Bolge, number>>, o: { simdi?: Bolge; catisma?: Bolge; kisit?: boolean }): StatePatch {
  const p: Record<string, Record<string, string | number>> = {};
  for (const b of BOLGELER) {
    const r = atama[b] ?? -1;
    p[`b-${b}`] = { r, d: b === o.catisma ? 'catisma' : b === o.simdi ? 'simdi' : r >= 0 ? 'atandi' : 'bos' };
  }
  for (const [a, b] of KOMSULAR) {
    const catisma = o.catisma !== undefined && (a === o.catisma || b === o.catisma) && (atama[a] ?? -1) + (atama[b] ?? -1) >= -1;
    p[`k-${a}-${b}`] = { d: catisma ? 'catisma' : o.kisit ? 'vurgu' : 'normal' };
  }
  sira.forEach((b, i) => {
    p[`s-${i}`] = { b, r: atama[b] ?? -1, d: b === o.catisma ? 'catisma' : b === o.simdi ? 'simdi' : 'normal' };
  });
  return p;
}

export function kisitUret(girdi: Readonly<Record<string, number>>): Uretim {
  const { renk, sira: siraNo } = girdiOf(girdi);
  const sira = SIRALAR[siraNo - 1] ?? SIRALAR[0] ?? [];
  const { olaylar, atama: sonuc } = geriIzle(renk, sira);
  const sayilar = (olay: readonly Olay[]) => {
    const { ataSayisi, geriSayisi } = oynat(olay);
    return { deger: { atama: ataSayisi, geri: geriSayisi }, hesap: { renk, ilk: sira[0] ?? '' } };
  };
  const steps: Step[] = [
    { id: 'harita', duration: 500, patch: { ...yama(sira, {}, {}), ...sayilar([]) } },
    { id: 'kisit', duration: 600, patch: yama(sira, {}, { kisit: true }) },
  ];
  const toplam = olaylar.length;
  const grup = Math.min(GRUP, toplam);
  let onceki = 0;
  for (let k = 1; k <= grup; k++) {
    const son = Math.ceil((k * toplam) / grup);
    const parca = olaylar.slice(onceki, son);
    onceki = son;
    const kadar = olaylar.slice(0, son);
    const { atama } = oynat(kadar);
    const sonOlay = kadar.at(-1);
    const geriVar = parca.some((o) => o.tur !== 'ata');
    steps.push({
      id: `${geriVar ? 'geri' : 'ata'}@${k}`,
      duration: 800,
      patch: {
        ...yama(sira, atama, sonOlay?.tur === 'tukendi' ? { catisma: sonOlay.bolge } : { simdi: sonOlay?.bolge }),
        ...sayilar(kadar),
      },
    });
  }
  steps.push({ id: sonuc ? 'cozum' : 'yok', duration: 900, patch: { ...yama(sira, sonuc ?? {}, {}), ...sayilar(olaylar) } }, { id: 'ozet', duration: 500 });
  return { timeline: { initial: {}, steps } };
}

// Defterle karşılaştırma: atama sayısı, geri dönüş sayısı ve çözüm bulunup bulunmadığı.
export function kisitOzeti(renk: number, sira: number): number[] {
  const { olaylar, atama } = geriIzle(renk, SIRALAR[sira - 1] ?? []);
  const { ataSayisi, geriSayisi } = oynat(olaylar);
  return [ataSayisi, geriSayisi, atama ? 1 : 0];
}
