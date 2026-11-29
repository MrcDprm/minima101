import type { Kutu } from './arazi.ts';

// Vektör düzleminin geometrisi: veri koordinatından sahne pikseline. İki eksende birim aynı uzunluktadır,
// böylece dik açılar ve uzunluklar çizimde bozulmaz.

export interface DuzlemOlcek {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly alan: Kutu;
}

export const birim = (o: DuzlemOlcek): number => o.alan.genislik / (o.xMax - o.xMin);
export const yMaxOf = (o: DuzlemOlcek): number => o.yMin + o.alan.yukseklik / birim(o);
export const px = (o: DuzlemOlcek, x: number): number => o.alan.x + (x - o.xMin) * birim(o);
export const py = (o: DuzlemOlcek, y: number): number => o.alan.y + o.alan.yukseklik - (y - o.yMin) * birim(o);

export const icinde = (o: DuzlemOlcek, x: number, y: number): boolean =>
  Number.isFinite(x) && Number.isFinite(y) && x >= o.xMin && x <= o.xMax && y >= o.yMin && y <= yMaxOf(o);

// Ok gövdesinin ucunu ok başının boyu kadar geri çeker; böylece gövde ok başının ucundan taşmaz.
export function okCizgisi(x0: number, y0: number, x1: number, y1: number, basBoyu: number) {
  const uzunluk = Math.hypot(x1 - x0, y1 - y0);
  if (uzunluk < 1e-9) return { x1: x0, y1: y0, x2: x0, y2: y0, uzunluk: 0 };
  const k = Math.max(0, uzunluk - basBoyu * 0.8) / uzunluk;
  return { x1: x0, y1: y0, x2: x0 + (x1 - x0) * k, y2: y0 + (y1 - y0) * k, uzunluk };
}

// Ucu (x1, y1) olan üçgen ok başı.
export function okBasiYolu(x0: number, y0: number, x1: number, y1: number, boy = 13, en = 6.5): string {
  const uzunluk = Math.hypot(x1 - x0, y1 - y0) || 1;
  const dx = (x1 - x0) / uzunluk;
  const dy = (y1 - y0) / uzunluk;
  const bx = x1 - dx * boy;
  const by = y1 - dy * boy;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${(bx - dy * en).toFixed(1)} ${(by + dx * en).toFixed(1)} L${(bx + dy * en).toFixed(1)} ${(by - dx * en).toFixed(1)}Z`;
}

// Ok etiketinin yeri: ucun biraz ötesinde, okun doğrultusunda. Yazının hangi ucundan hizalanacağı yöne göre seçilir.
export function etiketYeri(x0: number, y0: number, x1: number, y1: number, aralik = 16) {
  const uzunluk = Math.hypot(x1 - x0, y1 - y0) || 1;
  const dx = (x1 - x0) / uzunluk;
  const dy = (y1 - y0) / uzunluk;
  const x = x1 + dx * aralik;
  const y = y1 + dy * aralik + 5;
  const hiza: 'start' | 'middle' | 'end' = dx > 0.35 ? 'start' : dx < -0.35 ? 'end' : 'middle';
  return { x, y, hiza };
}

// Yay: merkez, yarıçap ve iki açı, radyan cinsinden; sahnede y aşağı baktığı için açı işareti çevrilir.
export function yayYolu(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy - r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy - r * Math.sin(a1);
  const buyuk = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  const yon = a1 > a0 ? 0 : 1;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${buyuk} ${yon} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
