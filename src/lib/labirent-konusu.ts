import type { StatePatch, Step } from '@root101/cekirdek';
import { ara, bul, HARITALAR, manhattan, type Algoritma, type Hucre } from './arama.ts';
import type { Uretim } from './konu.ts';

// Labirentte arama konularının ortak adım üreticisi: başlangıç, en çok altı açılma grubu, yol ve özet.
// Hücrelerin içinde gösterilecek sayı konuya göre seçilir: g yol maliyeti, h hedefe uzaklık tahmini, f ikisinin toplamı.
export type HucreSayisi = 'g' | 'h' | 'f' | null;

const GRUP = 6;
const anahtar = (h: Hucre) => `${h[0]},${h[1]}`;

export function labirentUret(algoritma: Algoritma, sayi: HucreSayisi, varsayilanHarita: number) {
  return (girdi: Readonly<Record<string, number>>): Uretim => {
    const no = Math.min(HARITALAR.length, Math.max(1, Math.round(girdi['harita'] ?? varsayilanHarita)));
    const harita = HARITALAR[no - 1] ?? [];
    const G = bul(harita, 'G');
    const sonuc = ara(harita, algoritma);
    const toplam = sonuc.kayitlar.length;
    const grup = Math.min(GRUP, toplam);
    const acikHucreler: Hucre[] = [];
    harita.forEach((satir, r) => [...satir].forEach((ch, c) => ch !== '#' && acikHucreler.push([r, c])));

    const durum = (idx: number, yol: ReadonlySet<string> = new Set()): StatePatch => {
      const kayit = sonuc.kayitlar[idx];
      const acilan = new Set(sonuc.kayitlar.slice(0, idx + 1).map((k) => anahtar(k.acilan)));
      const sinir = new Set((kayit?.sinir ?? []).map(anahtar));
      const patch: Record<string, Record<string, string | number>> = {};
      for (const h of acikHucreler) {
        const k = anahtar(h);
        const d = yol.has(k) ? 'yol' : acilan.has(k) ? 'ziyaret' : sinir.has(k) ? 'sinir' : 'acik';
        const g = kayit?.g.get(k);
        const n =
          sayi === 'h' ? manhattan(h, G) : g === undefined || d === 'acik' ? -1 : sayi === 'g' ? g : sayi === 'f' ? g + manhattan(h, G) : -1;
        patch[`c-${h[0]}-${h[1]}`] = { d, n };
      }
      return patch;
    };

    const baslangic: Record<string, Record<string, string | number>> = { harita: { no } };
    for (const h of acikHucreler) baslangic[`c-${h[0]}-${h[1]}`] = { d: 'acik', n: sayi === 'h' ? manhattan(h, G) : -1 };
    const steps: Step[] = [{ id: 'baslangic', duration: 500, patch: baslangic }];
    for (let k = 1; k <= grup; k++) {
      const idx = Math.ceil((k * toplam) / grup) - 1;
      const kayit = sonuc.kayitlar[idx];
      steps.push({
        id: `genislet@${k}`,
        duration: 700,
        patch: {
          ...durum(idx),
          simdi: { r: kayit?.acilan[0] ?? 0, c: kayit?.acilan[1] ?? 0 },
          deger: { acilan: idx + 1, sinir: kayit?.sinir.length ?? 0, yolUzunlugu: 0, maliyet: 0 },
        },
      });
    }
    const yolKumesi = new Set(sonuc.yol.map(anahtar));
    steps.push(
      {
        id: 'yol',
        duration: 900,
        patch: {
          ...durum(toplam - 1, yolKumesi),
          simdi: null,
          rota: { s: sonuc.yol.map((h) => `${h[0]},${h[1]}`).join(' ') },
          deger: { acilan: toplam, sinir: sonuc.kayitlar.at(-1)?.sinir.length ?? 0, yolUzunlugu: sonuc.yol.length - 1, maliyet: sonuc.maliyet },
        },
      },
      { id: 'ozet', duration: 500 },
    );
    return { timeline: { initial: { deger: { acilan: 0, sinir: 1, yolUzunlugu: 0, maliyet: 0 } }, steps } };
  };
}

// Defterle karşılaştırma: açılan hücre sayısı, yolun adım sayısı ve maliyeti.
export function labirentOzeti(algoritma: Algoritma, no: number): number[] {
  const s = ara(HARITALAR[no - 1] ?? [], algoritma);
  return [s.kayitlar.length, s.yol.length - 1, s.maliyet];
}
