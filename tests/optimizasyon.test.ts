import { describe, expect, it } from 'vitest';
import {
  bireyUygunlugu,
  caprazla,
  coz,
  dilimBul,
  enBuyuguSec,
  evrim,
  GA,
  mutasyon,
  ruletOlasiliklari,
  siraOlasiliklari,
  turnuvadaEnIyi,
  turnuvaSec,
} from '@/lib/genetik';
import { tohumluUretec } from '@/lib/rastgele';
import { ARALIK, GENEL_TEPE, genelTepedeMi, TAVLAMA, tavla, tepeTirman, uygunluk, VADI, yenidenBaslat, zirveyeYakinMi } from '@/lib/yerel-arama';
import { uret as araziUret } from '../icerik/06-optimizasyon/optimizasyon-arazisi/konu.ts';
import { ANLAR, uret as tavlamaUret } from '../icerik/06-optimizasyon/tavlama/konu.ts';
import { GOSTERILEN, uret as tepeUret } from '../icerik/06-optimizasyon/tepe-tirmanma/konu.ts';

describe('uygunluk arazisi', () => {
  it('genel tepe x = 8 civarında ve değeri 1, iki yerel tepe daha alçak', () => {
    let enIyi = 0;
    for (let x = 0; x <= 10; x += 0.001) if (uygunluk(x) > uygunluk(enIyi)) enIyi = x;
    expect(enIyi).toBeCloseTo(8, 2);
    expect(GENEL_TEPE).toBeCloseTo(1, 3);
    expect(uygunluk(1.5)).toBeLessThan(GENEL_TEPE - 0.3);
    expect(uygunluk(4.5)).toBeLessThan(GENEL_TEPE - 0.25);
  });

  it('değerler 0 ile 1 arasında', () => {
    for (let x = ARALIK.min; x <= ARALIK.max; x += 0.01) {
      expect(uygunluk(x)).toBeGreaterThan(0);
      expect(uygunluk(x)).toBeLessThanOrEqual(GENEL_TEPE);
    }
  });
});

describe('tepe tırmanma', () => {
  it('her adım daha yükseğe çıkar ve aralığın dışına taşmaz', () => {
    for (const x0 of [0, 2.3, 3, 6.1, 10]) {
      for (const d of [0.4, 1, 2]) {
        const yol = tepeTirman(x0, d);
        for (let i = 1; i < yol.length; i++) expect(uygunluk(yol[i] ?? 0)).toBeGreaterThan(uygunluk(yol[i - 1] ?? 0));
        for (const x of yol) expect(x >= ARALIK.min && x <= ARALIK.max).toBe(true);
      }
    }
  });

  it('3ten başlayınca yerel tepede, 6,5ten başlayınca genel tepede durur', () => {
    const yerel = tepeTirman(3, 0.5);
    expect(yerel.at(-1)).toBeCloseTo(4.5, 9);
    expect(genelTepedeMi(yerel.at(-1) ?? 0)).toBe(false);
    expect(genelTepedeMi(tepeTirman(6.5, 0.5).at(-1) ?? 0)).toBe(true);
  });

  it('genel tepe, iki tepe arasındaki vadinin sağında kalan her yerdir', () => {
    expect(VADI).toBeCloseTo(6.082, 2);
    expect(uygunluk(VADI)).toBeLessThan(uygunluk(VADI - 0.01));
    expect(uygunluk(VADI)).toBeLessThan(uygunluk(VADI + 0.01));
    expect(genelTepedeMi(VADI + 0.01)).toBe(true);
    expect(genelTepedeMi(VADI - 0.01)).toBe(false);
  });

  it('adım boyu zirveyi atlarsa genel tepede ama zirveden uzakta durur', () => {
    const son = tepeTirman(6.5, 0.6).at(-1) ?? 0;
    expect(son).toBeCloseTo(7.7, 9);
    expect(genelTepedeMi(son)).toBe(true);
    expect(zirveyeYakinMi(son)).toBe(false);
    expect(zirveyeYakinMi(tepeTirman(6.5, 0.5).at(-1) ?? 0)).toBe(true);
  });

  it('durduğu noktanın iki komşusu da daha alçak', () => {
    const d = 0.5;
    const son = tepeTirman(0.7, d).at(-1) ?? 0;
    expect(uygunluk(Math.max(0, son - d))).toBeLessThanOrEqual(uygunluk(son));
    expect(uygunluk(Math.min(10, son + d))).toBeLessThanOrEqual(uygunluk(son));
  });

  it('yeniden başlatma aynı tohumda aynı, başka tohumda farklı noktalardan başlar', () => {
    expect(yenidenBaslat(3, 5, 0.5)).toEqual(yenidenBaslat(3, 5, 0.5));
    expect(yenidenBaslat(3, 5, 0.5)).not.toEqual(yenidenBaslat(4, 5, 0.5));
  });
});

describe('tavlama benzetimi', () => {
  it('aynı tohumla aynı turlar; sıcaklık her turda soğutma oranıyla düşer', () => {
    const turlar = tavla(3, 0.3, 11);
    expect(turlar).toEqual(tavla(3, 0.3, 11));
    expect(turlar).toHaveLength(TAVLAMA.tur);
    turlar.forEach((t, i) => expect(t.sicaklik).toBeCloseTo(0.3 * TAVLAMA.sogutma ** i, 12));
  });

  it('daha iyi öneri hep kabul edilir, olasılık 0 ile 1 arasında, en iyi nokta gezilenlerin en yükseği', () => {
    for (const tohum of [1, 7, 11, 42]) {
      let enYuksek = uygunluk(3);
      for (const t of tavla(3, 0.5, tohum)) {
        if (t.fark >= 0) expect(t.kabul).toBe(true);
        expect(t.olasilik).toBeGreaterThanOrEqual(0);
        expect(t.olasilik).toBeLessThanOrEqual(1);
        expect(t.x).toBe(t.kabul ? t.oneri : t.x);
        expect(t.oneri >= ARALIK.min && t.oneri <= ARALIK.max).toBe(true);
        enYuksek = Math.max(enYuksek, uygunluk(t.x));
        expect(uygunluk(t.enIyi)).toBeCloseTo(enYuksek, 12);
      }
    }
  });

  it('varsayılan denemede kötü adımlar kabul edilir ve genel tepe bulunur', () => {
    const turlar = tavla(3, 0.3, 11);
    expect(turlar.some((t) => t.fark < 0 && t.kabul)).toBe(true);
    expect(genelTepedeMi(turlar.at(-1)?.enIyi ?? 0)).toBe(true);
  });
});

describe('genetik algoritma', () => {
  it('kod çözme uçları ve aralığı', () => {
    expect(coz('00000000')).toBe(0);
    expect(coz('11111111')).toBe(10);
    expect(coz('10000000')).toBeCloseTo((128 / 255) * 10, 12);
  });

  it('çaprazlama kesimden sonrasını takas eder; mutasyon oranı 0 ve 1 uçları', () => {
    expect(caprazla('11110000', '00001111', 3)).toEqual(['11101111', '00010000']);
    const r = tohumluUretec(1);
    expect(mutasyon('10101010', 0, r)).toEqual({ kromozom: '10101010', degisen: [] });
    expect(mutasyon('10101010', 1, r)).toEqual({ kromozom: '01010101', degisen: [0, 1, 2, 3, 4, 5, 6, 7] });
  });

  it('elitizm: en iyi uygunluk nesilden nesile düşmez, nüfus boyu ve kromozom boyu sabit', () => {
    for (const tohum of [1, 5, 9, 33]) {
      const { nesiller } = evrim(0.05, tohum);
      expect(nesiller).toHaveLength(GA.nesil + 1);
      let onceki = -Infinity;
      for (const n of nesiller) {
        expect(n).toHaveLength(GA.nufus);
        for (const k of n) expect(k).toMatch(/^[01]{8}$/);
        const enIyi = Math.max(...n.map(bireyUygunlugu));
        expect(enIyi).toBeGreaterThanOrEqual(onceki);
        onceki = enIyi;
      }
    }
  });

  it('mutasyon kapalıyken bütün bireylerde aynı olan bir bit hiç değişmez', () => {
    for (const tohum of [2, 5, 8]) {
      const { nesiller } = evrim(0, tohum);
      for (let g = 0; g < nesiller.length - 1; g++) {
        const n = nesiller[g] ?? [];
        for (let b = 0; b < GA.bit; b++) {
          const ortak = n.every((k) => k[b] === n[0]?.[b]);
          if (ortak) for (const k of nesiller[g + 1] ?? []) expect(k[b]).toBe(n[0]?.[b]);
        }
      }
    }
  });

  it('varsayılan denemede nüfus zirveye çıkar, mutasyonsuz aynı tohum yamaçta kalır', () => {
    const son = (oran: number) => {
      const n = evrim(oran, 5).nesiller.at(-1) ?? [];
      return coz(n[enBuyuguSec(n.map(bireyUygunlugu))] ?? '');
    };
    expect(zirveyeYakinMi(son(0.05))).toBe(true);
    // Mutasyonsuz nüfus genel tepenin yamacında kalır; zirveye çıkaracak bit değişikliği gelmez.
    expect(genelTepedeMi(son(0))).toBe(true);
    expect(zirveyeYakinMi(son(0))).toBe(false);
  });
});

describe('seçim yöntemleri', () => {
  const U = [0.92, 0.55, 0.4, 0.25, 0.12, 0.06];

  it('rulet ve sıralama olasılıklarının toplamı 1', () => {
    const toplam = (p: number[]) => p.reduce((a, b) => a + b, 0);
    expect(toplam(ruletOlasiliklari(U))).toBeCloseTo(1, 12);
    expect(toplam(siraOlasiliklari(U))).toBeCloseTo(1, 12);
    expect(siraOlasiliklari(U).map((p) => p * 21)).toEqual([6, 5, 4, 3, 2, 1].map((v) => expect.closeTo(v, 12)));
  });

  it('sıralama uygunluğun büyüklüğüne bakmaz, eşitlikte önce gelen üst sırada', () => {
    expect(siraOlasiliklari([100, 2, 1])).toEqual(siraOlasiliklari([3, 2, 1]));
    expect(siraOlasiliklari([1, 1]).map((p) => p * 3)).toEqual([expect.closeTo(2, 12), expect.closeTo(1, 12)]);
  });

  it('dilim bulma uçlarda doğru bireyi verir', () => {
    const p = [0.5, 0, 0.5];
    expect(dilimBul(p, 0)).toBe(0);
    expect(dilimBul(p, 0.4999)).toBe(0);
    expect(dilimBul(p, 0.5)).toBe(2);
    expect(dilimBul(p, 0.9999999)).toBe(2);
    // Yuvarlama yüzünden toplam 1'in biraz altında kalsa da son birey seçilir.
    expect(dilimBul([0.3, 0.3, 0.3999999], 0.99999995)).toBe(2);
  });

  it('turnuvada en uygun aday kazanır; en iyinin seçilme olasılığı formülü', () => {
    for (let t = 1; t <= 30; t++) {
      const sonuc = turnuvaSec(U, 3, tohumluUretec(t));
      expect(sonuc.adaylar).toHaveLength(3);
      expect(sonuc.kazanan).toBe(sonuc.adaylar[enBuyuguSec(sonuc.adaylar.map((a) => U[a] ?? 0))]);
    }
    expect(turnuvadaEnIyi(6, 1)).toBeCloseTo(1 / 6, 12);
    expect(turnuvadaEnIyi(6, 2)).toBeCloseTo(11 / 36, 12);
  });
});

// Konuların zaman çizelgesinden bir adımın yamasını bulur.
type Cizelge = ReturnType<typeof tepeUret>['timeline'];
const adim = (t: Cizelge, id: string) => t.steps.find((s) => s.id === id);
const idler = (t: Cizelge) => t.steps.map((s) => s.id);

describe('optimizasyon konularının adımları', () => {
  it('arazi: aday tam genel tepeye düşerse isabet, yoksa sonuç adımı', () => {
    expect(idler(araziUret({ x: 3, n: 6 }).timeline)).toContain('isabet');
    expect(idler(araziUret({ x: 3, n: 5 }).timeline)).toContain('sonuc');
    expect(idler(araziUret({ x: 3, n: 5 }).timeline)).not.toContain('isabet');
  });

  it('tepe tırmanma: zirve, yamaç ve takıldı ayrı adımlar', () => {
    expect(idler(tepeUret({ x0: 6.5, d: 0.5, tohum: 1 }).timeline)).toContain('zirve');
    expect(idler(tepeUret({ x0: 6.5, d: 0.6, tohum: 1 }).timeline)).toContain('yamac');
    expect(idler(tepeUret({ x0: 3, d: 0.5, tohum: 1 }).timeline)).toContain('takildi');
  });

  it('tepe tırmanma: tek seferde geçilen her adım grafiğe nokta olarak düşer', () => {
    let bulundu = false;
    // Girdi aralığındaki adım boylarında tırmanış en çok 5 adım sürer; uzun tırmanış için daha küçük adım verilir.
    for (let x0 = 0; x0 <= 10 && !bulundu; x0 += 0.1) {
      const hareket = tepeTirman(x0, 0.1).length - 1;
      if (hareket <= GOSTERILEN) continue;
      bulundu = true;
      const yama = adim(tepeUret({ x0, d: 0.1, tohum: 1 }).timeline, 'devam')?.patch ?? {};
      for (let i = GOSTERILEN + 1; i <= hareket; i++) expect(yama[`nokta-${i}`]).toBeDefined();
    }
    expect(bulundu).toBe(true);
  });

  it('tavlama: kenarda kırpılan öneri aynı nokta adımıdır ve işaret çizilmez', () => {
    const tohum = Array.from({ length: 99 }, (_, i) => i + 1).find((t) => tavla(0, 0.3, t)[0]?.fark === 0);
    expect(tohum).toBeDefined();
    const t = tavlamaUret({ x0: 0, t0: 0.3, tohum: tohum ?? 1 }).timeline;
    expect(idler(t)).toContain('ayni');
    expect(adim(t, 'oneri')?.patch?.['isaret-oneri']).toBeNull();
  });

  it('tavlama: başlangıçta öneriye bağlı değerler çizgi, grafik tur numarasıyla çizilir', () => {
    const t = tavlamaUret({ x0: 3, t0: 0.3, tohum: 11 }).timeline;
    expect(t.initial['hesap']).toMatchObject({ fOneri: '–', fark: '–', olasilik: '–' });
    expect(t.initial['grafik']).toMatchObject({ n: TAVLAMA.tur });
    ANLAR.forEach((an, i) => expect(adim(t, `an@${i + 1}`)?.patch?.[`nokta-${i + 1}`]).toMatchObject({ i: an }));
  });

  it('tavlama: kötü adımın düşüşü artı sayı olarak yazılır', () => {
    const yama = adim(tavlamaUret({ x0: 3, t0: 0.3, tohum: 11 }).timeline, 'kotu')?.patch ?? {};
    const deger = yama['deger'] as Record<string, number>;
    expect(deger['dusus']).toBeGreaterThan(0);
    expect(deger['dusus']).toBeCloseTo(-(deger['fark'] ?? 0), 12);
  });
});
