import { HARITALAR } from './arama.ts';
import type { Girdi } from './konu.ts';

// Labirentin kendisi de girdidir: her hücre bir sayı, 0 düz yol, 1 çamur, 2 duvar; başlangıç ve hedef ayrı
// iki satır ve sütun girdisidir. Bu girdiler panelde tek tek görünmez, sahnede kalemle çizilir. Hazır harita
// girdisi değişince bütün hücreler o haritadan yeniden dolar.
export const SATIR = HARITALAR[0]?.length ?? 7;
export const SUTUN = HARITALAR[0]?.[0]?.length ?? 12;

export const KALEMLER = ['duvar', 'camur', 'duz', 'baslangic', 'hedef'] as const;
export type Kalem = (typeof KALEMLER)[number];

const KOD: Readonly<Record<string, number>> = { '.': 0, S: 0, G: 0, '~': 1, '#': 2 };
const HARF = ['.', '~', '#'] as const;

export const hucreId = (r: number, c: number) => `h${r}_${c}`;

// Bir hazır haritanın bütün girdileri: hücreler, başlangıç ve hedef.
export function hazirGirdi(no: number): Record<string, number> {
  const harita = HARITALAR[no - 1] ?? HARITALAR[0] ?? [];
  const g: Record<string, number> = { harita: no };
  harita.forEach((satir, r) =>
    [...satir].forEach((ch, c) => {
      g[hucreId(r, c)] = KOD[ch] ?? 0;
      if (ch === 'S') [g['sr'], g['sc']] = [r, c];
      if (ch === 'G') [g['gr'], g['gc']] = [r, c];
    }),
  );
  return g;
}

export function labirentGirdileri(varsayilanNo: number): Girdi[] {
  const v = hazirGirdi(varsayilanNo);
  const gizli = (id: string, max: number): Girdi => ({ id, min: 0, max, adim: 1, varsayilan: v[id] ?? 0, gizli: true });
  const hucreler: Girdi[] = [];
  for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) hucreler.push(gizli(hucreId(r, c), 2));
  return [
    { id: 'harita', min: 1, max: HARITALAR.length, adim: 1, varsayilan: varsayilanNo },
    ...hucreler,
    gizli('sr', SATIR - 1),
    gizli('sc', SUTUN - 1),
    gizli('gr', SATIR - 1),
    gizli('gc', SUTUN - 1),
  ];
}

// Girdilerden labirentin satırları. Verilmeyen hücre, örneğin defterin yalnızca harita numarası verdiği
// örneklerde, hazır haritadan gelir. Başlangıç ve hedefin altındaki hücre her zaman açıktır.
export function haritaOf(g: Readonly<Record<string, number>>, varsayilanNo: number): string[] {
  const no = Math.min(HARITALAR.length, Math.max(1, Math.round(g['harita'] ?? varsayilanNo)));
  const hazir = hazirGirdi(no);
  const oku = (id: string) => Math.round(g[id] ?? hazir[id] ?? 0);
  const [sr, sc] = [oku('sr'), oku('sc')];
  let [gr, gc] = [oku('gr'), oku('gc')];
  // Başlangıç ile hedef aynı hücreye düşerse hedef karşı köşeye geçer; ızgaranın sütun sayısı çift olduğu için
  // karşı köşe hiçbir zaman başlangıcın kendisi değildir.
  if (gr === sr && gc === sc) [gr, gc] = [SATIR - 1 - sr, SUTUN - 1 - sc];
  const satirlar: string[] = [];
  for (let r = 0; r < SATIR; r++) {
    let s = '';
    for (let c = 0; c < SUTUN; c++) {
      if (r === sr && c === sc) s += 'S';
      else if (r === gr && c === gc) s += 'G';
      else s += HARF[Math.min(2, Math.max(0, oku(hucreId(r, c))))] ?? '.';
    }
    satirlar.push(s);
  }
  return satirlar;
}

// Hazır harita değişince hücreler o haritadan dolar; elle çizilen labirent o zaman bırakılır.
export function labirentUyarla(eski: Readonly<Record<string, number>>, yeni: Readonly<Record<string, number>>): Record<string, number> {
  if (yeni['harita'] !== eski['harita']) return { ...yeni, ...hazirGirdi(yeni['harita'] ?? 1) };
  return { ...yeni };
}

// Kalemin bir hücreye dokunuşu. Başlangıç ve hedef duvarla örtülmez, ikisi aynı hücreye konmaz; böyle bir
// dokunuş hiçbir şeyi değiştirmez. Başlangıç ya da hedef taşınınca geldiği hücre açık yol olur.
export function labirentBoya(hedef: string, kalem: string, g: Readonly<Record<string, number>>): Record<string, number> {
  const m = /^(\d+),(\d+)$/.exec(hedef);
  if (!m) return {};
  const [r, c] = [Number(m[1]), Number(m[2])];
  if (r >= SATIR || c >= SUTUN) return {};
  const baslangic = g['sr'] === r && g['sc'] === c;
  const hedefte = g['gr'] === r && g['gc'] === c;
  const id = hucreId(r, c);
  if (kalem === 'baslangic') return hedefte ? {} : { sr: r, sc: c, [id]: 0 };
  if (kalem === 'hedef') return baslangic ? {} : { gr: r, gc: c, [id]: 0 };
  if (baslangic || hedefte) return {};
  if (kalem === 'duvar') return { [id]: 2 };
  if (kalem === 'camur') return { [id]: 1 };
  if (kalem === 'duz') return { [id]: 0 };
  return {};
}
