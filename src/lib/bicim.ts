import type { Value } from '@root101/cekirdek';

// Metindeki {ad} yerlerini doldurur. Sayılar dile göre biçimlenir: Türkçede ondalık virgül.
// Bilinmeyen bir ad olduğu gibi bırakılır; bunu metin testleri yakalar.
export function doldur(metin: string, degerler: Readonly<Record<string, Value | undefined>>, dil: 'tr' | 'en' = 'tr'): string {
  return metin.replace(/\{(\w+)\}/g, (tam, ad: string) => {
    const v = degerler[ad];
    if (v === undefined) return tam;
    return typeof v === 'number' ? sayi(v, dil) : String(v);
  });
}

// Tam sayılar ondalıksız, diğerleri iki basamakla; çok büyük sayılar bilimsel gösterimle.
export function sayi(v: number, dil: 'tr' | 'en' = 'tr'): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '?';
  if (Math.abs(v) >= 1e6) return v.toExponential(1).replace('-', '−');
  const yuvarlak = Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v;
  const metin = Number.isInteger(yuvarlak)
    ? String(yuvarlak)
    : yuvarlak.toLocaleString(dil === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return metin.replace('-', '−');
}

// Kod içindeki sayılar Python yazımıyla: ondalık nokta, eksi işareti tire.
export function koddaSayi(v: number): string {
  if (Number.isInteger(v)) return `${v}.0`;
  return String(Number(v.toFixed(4)));
}

// {ad} ondalıklı sayı olarak, {ad:t} tam sayı olarak yazılır; range({k:t}) gibi yerlerde tam sayı gerekir.
export function koduDoldur(satir: string, girdi: Readonly<Record<string, number>>): string {
  return satir.replace(/\{(\w+)(:t)?\}/g, (tam, ad: string, tamSayi?: string) => {
    const v = girdi[ad];
    if (v === undefined) return tam;
    return tamSayi ? String(Math.round(v)) : koddaSayi(v);
  });
}
