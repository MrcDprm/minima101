import { contours } from 'd3-contour';
import { ESIKLER, hx, hy, type YuzeyCizimi, type YuzeyVerisi } from '@/components/sahneler/YuzeySahnesi.tsx';
import { ALAN, tepeNoktasi, yukseklik, type YuzeyAdi } from './yuzey.ts';

// Bu dosya yalnızca sayfa derlenirken çalışır: d3-contour tarayıcıya giden pakete girmez.

// Bant hesabının ızgarası: her eksende bu kadar örnek, aralık 10 / 60 birim.
export const BANT_IZGARASI = 61;

// d3-contour değer dizisini satır satır bekler: önce x artar, sonra y. i sıradaki değerin merkezi ızgarada
// i + 0,5'tedir, bu yüzden ızgara koordinatı g, değer sırası g − 0,5'e karşılık gelir.
const adim = (ALAN.max - ALAN.min) / (BANT_IZGARASI - 1);
const izgaradanX = (g: number) => ALAN.min + (g - 0.5) * adim;
const izgaradanY = (g: number) => ALAN.min + (g - 0.5) * adim;

function halkaYolu(halka: readonly (readonly number[])[]): string {
  return (
    halka
      .map(([gx = 0, gy = 0], i) => `${i ? 'L' : 'M'}${hx(izgaradanX(gx)).toFixed(1)} ${hy(izgaradanY(gy)).toFixed(1)}`)
      .join('') + 'Z'
  );
}

// Bir yüzeyin eş yükselti bantları: her eşik için eşiğin üstünde kalan bölgenin SVG yolu. Yollar sırayla, alttan
// üste boyanır; her bant bir öncekinin içinde kalır. Delikler, yani bölgenin içindeki çukurlar, evenodd
// dolgusuyla boş kalır.
export function bantlar(ad: YuzeyAdi): string[] {
  const degerler: number[] = [];
  for (let j = 0; j < BANT_IZGARASI; j++) {
    for (let i = 0; i < BANT_IZGARASI; i++) degerler.push(yukseklik(ad, ALAN.min + i * adim, ALAN.min + j * adim));
  }
  return contours()
    .size([BANT_IZGARASI, BANT_IZGARASI])
    .thresholds([...ESIKLER])(degerler)
    .map((c) => c.coordinates.flatMap((cokgen) => cokgen.map(halkaYolu)).join(''));
}

export function yuzeyCizimi(ad: YuzeyAdi): YuzeyCizimi {
  return { bantlar: bantlar(ad), tepe: tepeNoktasi(ad) };
}

export function yuzeyVerisi(adlar: readonly YuzeyAdi[]): YuzeyVerisi {
  return Object.fromEntries(adlar.map((ad) => [ad, yuzeyCizimi(ad)]));
}
