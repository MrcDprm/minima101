import type { Alet, AraziTanimi } from './konu.ts';
import { esitMi } from './konu.ts';
import { tohumluUretec } from './rastgele.ts';

// 6. ünitenin ilk konularının ortak arazisi: üç Gauss tepesinin toplamı, x 0 ile 10 arasında.
// Karar kaydı 002: ünite en yükseği arar; alçak iki tepe yerel, en sağdaki genel tepedir.
export const ARALIK = { min: 0, max: 10 } as const;
export const TEPELER = [
  { merkez: 1.5, genislik: 0.7, yukseklik: 0.45 },
  { merkez: 4.5, genislik: 0.8, yukseklik: 0.7 },
  { merkez: 8, genislik: 0.9, yukseklik: 1 },
] as const;

export function uygunluk(x: number): number {
  let toplam = 0;
  for (const t of TEPELER) toplam += t.yukseklik * Math.exp(-((x - t.merkez) ** 2) / (2 * t.genislik ** 2));
  return toplam;
}

// Arazi sahnesinin tanımı: bayrak en yüksek noktada. yMax, genel tepenin bayrağı ve yazısı köşedeki grafiğe
// değmesin diye 1,5; tepe sahnenin üçte ikisi yüksekliğinde kalır.
export const UYGUNLUK_ARAZISI: AraziTanimi = { wMin: ARALIK.min, wMax: ARALIK.max, yMax: 1.5, f: uygunluk, hedef: 'tepe' };

// Topun durduğu noktayı bir girdiye bağlayan alet. Top o noktadayken halka topun çevresinde, yoksa yüzeyde durur.
export function topAleti(girdi: string, varsayilan: number): Alet {
  return {
    id: girdi,
    girdiler: [girdi],
    yon: 'x',
    yer: (g, f) => {
      const x = g[girdi] ?? varsayilan;
      const top = f['top']?.['w'];
      return { x, top: typeof top === 'number' && esitMi(top, x) };
    },
    tasi: (n) => ({ [girdi]: n.x }),
  };
}

// a ile b arasındaki vadinin dibi, üçte bir aramasıyla. Arada tek bir çukur olduğu için arama ona yakınsar.
function vadiDibi(a: number, b: number): number {
  for (let k = 0; k < 100; k++) {
    const m1 = a + (b - a) / 3;
    const m2 = b - (b - a) / 3;
    if (uygunluk(m1) < uygunluk(m2)) b = m2;
    else a = m1;
  }
  return (a + b) / 2;
}

// Genel tepenin eteği: 4,5 ve 8'deki tepelerin arasındaki vadinin dibi, x yaklaşık 6,08.
// Bu noktanın sağındaki her yer genel tepenin üstündedir; oradan yukarı giden genel tepeye çıkar.
export const VADI = vadiDibi(TEPELER[1].merkez, TEPELER[2].merkez);
export const genelTepedeMi = (x: number): boolean => x > VADI;

// Zirveye yakınlık: uygunluğu genel tepenin değerine bu kadar yakın olan nokta zirvede sayılır.
export const GENEL_TEPE = uygunluk(8);
export const ZIRVE_PAYI = 0.05;
export const zirveyeYakinMi = (x: number): boolean => uygunluk(x) >= GENEL_TEPE - ZIRVE_PAYI;

const kirp = (x: number): number => Math.min(ARALIK.max, Math.max(ARALIK.min, x));

// Tepe tırmanma: iki komşuya, x − d ve x + d'ye bakar, daha iyisine geçer. İkisi de daha kötüyse durur.
// Dönen dizinin ilk elemanı başlangıç, sonrakiler her adımın sonucu.
export const TIRMANMA_SINIRI = 200;
export function tepeTirman(x0: number, d: number): number[] {
  const yol = [x0];
  let x = x0;
  for (let i = 0; i < TIRMANMA_SINIRI; i++) {
    const sol = kirp(x - d);
    const sag = kirp(x + d);
    // Eşitlikte sol seçilir; Python'daki max(sol, sag, key=f) de öyle yapar.
    const aday = uygunluk(sol) >= uygunluk(sag) ? sol : sag;
    if (uygunluk(aday) <= uygunluk(x)) break;
    x = aday;
    yol.push(x);
  }
  return yol;
}

// Rastgele yeniden başlatma: n rastgele noktadan tırmanır; her tırmanışın vardığı yer döner.
export function yenidenBaslat(tohum: number, n: number, d: number): { baslangic: number; son: number }[] {
  const r = tohumluUretec(tohum);
  const sonuclar: { baslangic: number; son: number }[] = [];
  for (let i = 0; i < n; i++) {
    const baslangic = r.aralik(ARALIK.min, ARALIK.max);
    const yol = tepeTirman(baslangic, d);
    sonuclar.push({ baslangic, son: yol[yol.length - 1] ?? baslangic });
  }
  return sonuclar;
}

// Tavlama benzetiminin bir turu: önerilen nokta, uygunluk farkı, kabul olasılığı ve sonuç.
export interface TavlamaTuru {
  readonly tur: number;
  readonly sicaklik: number;
  readonly oneri: number;
  readonly fark: number;
  readonly olasilik: number;
  readonly kabul: boolean;
  readonly x: number;
  readonly enIyi: number;
}

export const TAVLAMA = { tur: 80, sogutma: 0.94, sapma: 1.2 } as const;

// Tavlama benzetimi: her turda yakında rastgele bir nokta önerilir. Daha iyiyse kabul edilir; daha kötüyse
// exp(fark / sıcaklık) olasılıkla yine kabul edilir. Sıcaklık her turda soğutma oranıyla çarpılır.
// Rastgele sayılar şu sırayla çekilir: önce öneri için bir normal sayı, fark negatifse bir de kabul için.
export function tavla(x0: number, sicaklik0: number, tohum: number): TavlamaTuru[] {
  const r = tohumluUretec(tohum);
  const turlar: TavlamaTuru[] = [];
  let x = x0;
  let enIyi = x0;
  let sicaklik = sicaklik0;
  for (let tur = 1; tur <= TAVLAMA.tur; tur++) {
    const oneri = kirp(x + r.normal(0, TAVLAMA.sapma));
    const fark = uygunluk(oneri) - uygunluk(x);
    const olasilik = fark >= 0 ? 1 : Math.exp(fark / sicaklik);
    const kabul = fark >= 0 || r.sayi() < olasilik;
    if (kabul) x = oneri;
    if (uygunluk(x) > uygunluk(enIyi)) enIyi = x;
    turlar.push({ tur, sicaklik, oneri, fark, olasilik, kabul, x, enIyi });
    sicaklik *= TAVLAMA.sogutma;
  }
  return turlar;
}
