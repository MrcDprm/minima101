import type { StatePatch } from '@root101/cekirdek';
import { GIZLI, N } from './rakam.ts';

// Rakam konularının ortak yerleşimi: solda 12 × 12 çizim ızgarası, ortada küçük ızgaralar, sağda on olasılık
// çubuğu. Yerler sahne pikselidir.
export const YER = {
  girdi: { x: 20, y: 38, h: 22 },
  ortaUst: { x: 304, y: 38 },
  ortaAlt: { x: 304, y: 180 },
  cubuk: { x: 434, y: 38, aralik: 26.4, uzunluk: 70 },
  baslikY: 28,
} as const;

export const ORTA_X = YER.ortaUst.x + 54;
const GIZLI_SUTUN = 8;
const GIZLI_H = 14;

const liste = (v: readonly number[]) => v.map((x) => Number(x.toFixed(3))).join(',');

export function cizimIzgarasi(izgara: readonly number[], dokun: string): StatePatch {
  return { 'izgara-girdi': { ...YER.girdi, n: N, v: liste(izgara), mod: 'ikili', dokun } };
}

export function kucukIzgara(id: string, yer: { x: number; y: number }, v: readonly number[], mod: 'ikili' | 'gri' | 'isi', ek: Record<string, number | string> = {}): StatePatch {
  return { [`izgara-${id}`]: { ...yer, h: 9, n: N, v: liste(v), mod, ...ek } };
}

// Gizli katman: 32 nöron 4 satır 8 sütun, değer en büyüğe bölünüp griye çevrilir.
export function gizliIzgara(gizli: readonly number[], yer: { x: number; y: number }, ek: Record<string, number | string> = {}): StatePatch {
  const enBuyuk = Math.max(1e-9, ...gizli);
  return { 'izgara-gizli': { ...yer, h: GIZLI_H, n: GIZLI_SUTUN, m: GIZLI / GIZLI_SUTUN, v: liste(gizli.map((h) => h / enBuyuk)), mod: 'gri', ...ek } };
}

export function cubuklar(p: readonly number[], vurgu = -1): StatePatch {
  return Object.fromEntries(
    p.map((v, k) => [`cubuk-${k}`, { x: YER.cubuk.x, y: YER.cubuk.y + k * YER.cubuk.aralik, uzunluk: YER.cubuk.uzunluk, deger: v, etiket: String(k), vurgu: k === vurgu ? 1 : 0 }]),
  );
}

export const yazi = (id: string, x: number, etiket: string, y: number = YER.baslikY): StatePatch => ({ [`yazi-${id}`]: { x, y, etiket } });

// İkinci en olası rakam ve olasılığı: kararsız tahminde metin bunu da söyler.
export function ikinci(p: readonly number[], tahmin: number) {
  let k = tahmin === 0 ? 1 : 0;
  p.forEach((v, i) => {
    if (i !== tahmin && v > (p[k] ?? 0)) k = i;
  });
  return { ikinci: k, ikinciP: p[k] ?? 0 };
}
