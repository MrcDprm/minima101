import { describe, expect, it } from 'vitest';
import { ARI, ariKolonisi, bitis, dagilim, enBuyukSira, griKurt, KURT, parcacikSurusu, PSO, rulet, tirman, yuzeyOf, zirvedeMi, type Konum } from '@/lib/suru';
import { ALAN, tepeNoktasi, TEPELER, yukseklik, type YuzeyAdi } from '@/lib/yuzey';
import { uret as ariUret } from '../icerik/06-optimizasyon/ari-kolonisi/konu.ts';
import { uret as kurtUret } from '../icerik/06-optimizasyon/gri-kurt/konu.ts';
import { uret as psoUret } from '../icerik/06-optimizasyon/parcacik-surusu/konu.ts';

const idler = (u: { timeline: { steps: readonly { id: string }[] } }) => u.timeline.steps.map((s) => s.id);
const alandaMi = (k: Konum) => Math.abs(k.x) <= ALAN.max && Math.abs(k.y) <= ALAN.max;
const son = (u: { timeline: { steps: readonly { id: string; patch?: unknown }[] } }) => u.timeline.steps.at(-1);
const sonDeger = (u: Parameters<typeof son>[0]) => (son(u)?.patch as { deger: Record<string, number> } | undefined)?.deger ?? {};
const TOHUMLAR = Array.from({ length: 30 }, (_, i) => i + 1);

describe('ortak', () => {
  it('yüzey girdisi 1, 2, 3 adlara çevrilir; aralık dışı sınıra çekilir', () => {
    expect([1, 2, 3].map((g) => yuzeyOf(g, 1))).toEqual(['tek', 'iki', 'cok']);
    expect(yuzeyOf(0, 1)).toBe('tek');
    expect(yuzeyOf(9, 1)).toBe('cok');
    expect(yuzeyOf(undefined, 2)).toBe('iki');
  });

  it('en büyük sıra eşitlikte ilkini verir; zirve, en yüksek noktaya yakınlıkla ölçülür', () => {
    expect(enBuyukSira([1, 3, 3, 2])).toBe(1);
    const t = tepeNoktasi('cok');
    expect(zirvedeMi('cok', t)).toBe(true);
    expect(zirvedeMi('cok', { x: t.x + 0.5, y: t.y })).toBe(false);
    expect(dagilim([{ x: 0, y: 0 }, { x: 3, y: 4 }], { x: 0, y: 0 })).toBe(2.5);
  });

  it('tırmanış en yüksek tepenin yamacından zirveye, alçak bir tepenin yamacından o tepeye varır', () => {
    const t = tepeNoktasi('iki');
    const z = tirman('iki', { x: t.x + 0.8, y: t.y - 0.6 });
    expect(Math.hypot(z.x - t.x, z.y - t.y)).toBeLessThan(0.01);
    // İki tepeli yüzeyde alçak tepe: en yüksek olmayan tepenin merkezi.
    const alcak = TEPELER.iki.find((p) => Math.hypot(p.x - t.x, p.y - t.y) > 1);
    expect(alcak).toBeDefined();
    const y = tirman('iki', { x: (alcak?.x ?? 0) + 0.3, y: alcak?.y ?? 0 });
    expect(zirvedeMi('iki', y)).toBe(false);
    expect(yukseklik('iki', y.x, y.y)).toBeLessThan(0.8);
  });

  it('bitiş: zirve, baştan, yamaç ve yerel tepe ayrılır', () => {
    const t = tepeNoktasi('cok');
    const uzak = { x: t.x - 2, y: t.y };
    expect(bitis('cok', uzak, [uzak, t])).toEqual({ id: 'zirve', bulundugu: 2 });
    expect(bitis('cok', t, [t, t])).toEqual({ id: 'bastan', bulundugu: 0 });
    expect(bitis('tek', { x: -4, y: -4 }, []).id).toBe('yaklasti');
    expect(bitis('cok', uzak, [uzak]).id).toBe('takildi');
  });

  // Yerel tepe bitişi gerçekten daha alçak bir tepede, yamaç bitişi gerçekten en yüksek tepede olmalı; tek
  // tepeli yüzeyde yerel tepe yoktur.
  it.each([
    ['parçacık sürüsü', (ad: number, t: number) => psoUret({ yuzey: ad, w: 0.7, c2: 1.5, tohum: t }), (ad: number, t: number) => parcacikSurusu(['tek', 'iki', 'cok'][ad - 1] as YuzeyAdi, 0.7, 1.5, t).turlar.at(-1)?.enIyi],
    ['arı kolonisi', (ad: number, t: number) => ariUret({ yuzey: ad, limit: 10, tohum: t }), (ad: number, t: number) => ariKolonisi(['tek', 'iki', 'cok'][ad - 1] as YuzeyAdi, 10, t).turlar.at(-1)?.enIyi],
    ['gri kurt', (ad: number, t: number) => kurtUret({ yuzey: ad, a0: 2, tohum: t }), (ad: number, t: number) => griKurt(['tek', 'iki', 'cok'][ad - 1] as YuzeyAdi, 2, t).turlar.at(-1)?.liderler[0]],
  ])('%s: bitiş adımı en iyi noktanın tepesine uyar', (_, uretFn, enIyiFn) => {
    for (const ad of [1, 2, 3]) {
      const yuzey = (['tek', 'iki', 'cok'] as const)[ad - 1] ?? 'tek';
      for (const t of TOHUMLAR) {
        const id = son(uretFn(ad, t))?.id;
        const k = enIyiFn(ad, t) ?? { x: 0, y: 0 };
        const tepe = tirman(yuzey, k);
        if (id === 'takildi') {
          expect(ad).not.toBe(1);
          expect(yukseklik(yuzey, tepe.x, tepe.y)).toBeLessThan(0.999);
        }
        if (id === 'yaklasti') {
          expect(zirvedeMi(yuzey, k)).toBe(false);
          expect(zirvedeMi(yuzey, tepe)).toBe(true);
        }
        if (id === 'zirve') expect(sonDeger(uretFn(ad, t))['bulundugu']).toBeGreaterThan(0);
      }
    }
  });
});

describe('parçacık sürüsü', () => {
  it('aynı tohumla aynı sonuç; parçacıklar alanda kalır; sürünün en iyisi hiç düşmez', () => {
    const a = parcacikSurusu('cok', 0.7, 1.5, 4);
    expect(parcacikSurusu('cok', 0.7, 1.5, 4)).toEqual(a);
    expect(a.turlar).toHaveLength(PSO.tur);
    let onceki = a.baslangic.enIyiDeger;
    for (const t of a.turlar) {
      expect(t.konumlar).toHaveLength(PSO.parcacik);
      expect(t.konumlar.every(alandaMi)).toBe(true);
      expect(t.enIyiDeger).toBeGreaterThanOrEqual(onceki);
      onceki = t.enIyiDeger;
      // Kişisel en iyi, parçacığın bulunduğu yerden alçak olamaz.
      t.kisisel.forEach((p, i) => {
        const k = t.konumlar[i] ?? p;
        expect(yukseklik('cok', p.x, p.y)).toBeGreaterThanOrEqual(yukseklik('cok', k.x, k.y));
      });
    }
  });

  it('ilk turda kendi en iyisine çekim sıfır, adım hız sınırını aşmaz', () => {
    const { ayrinti, baslangic } = parcacikSurusu('cok', 0.7, 1.5, 4);
    expect(ayrinti).not.toBeNull();
    expect(ayrinti?.bilissel).toEqual({ x: 0, y: 0 });
    // Sosyal çekim sürünün en iyisine doğrudur ve en fazla c2 kere uzaklık kadardır; atalet en fazla w kadardır,
    // çünkü başlangıç hızı −1 ile 1 arasında.
    for (const e of ['x', 'y'] as const) {
      const uzaklik = baslangic.enIyi[e] - (ayrinti?.once[e] ?? 0);
      const sosyal = ayrinti?.sosyal[e] ?? 0;
      expect(sosyal * uzaklik).toBeGreaterThanOrEqual(0);
      expect(Math.abs(sosyal)).toBeLessThanOrEqual(1.5 * Math.abs(uzaklik));
      expect(Math.abs(ayrinti?.atalet[e] ?? 0)).toBeLessThanOrEqual(0.7);
      // Hız sınırı ve alan sınırı aşılmadıysa adım üç terimin toplamıdır.
      const toplam = (ayrinti?.atalet[e] ?? 0) + (ayrinti?.bilissel[e] ?? 0) + sosyal;
      const sonra = (ayrinti?.once[e] ?? 0) + toplam;
      if (Math.abs(toplam) < PSO.vmax && Math.abs(sonra) < ALAN.max) expect(ayrinti?.sonra[e]).toBeCloseTo(sonra, 12);
    }
    const sifir = parcacikSurusu('cok', 0, 1.5, 4).ayrinti?.atalet;
    expect(Math.abs(sifir?.x ?? 1) + Math.abs(sifir?.y ?? 1)).toBe(0);
    const dx = Math.abs((ayrinti?.sonra.x ?? 0) - (ayrinti?.once.x ?? 0));
    const dy = Math.abs((ayrinti?.sonra.y ?? 0) - (ayrinti?.once.y ?? 0));
    expect(Math.max(dx, dy)).toBeLessThanOrEqual(PSO.vmax);
  });

  it('varsayılan denemede zirve bulunur; başka tohumda yerel tepede kalır; uyarılar', () => {
    const varsayilan = idler(psoUret({ yuzey: 3, w: 0.7, c2: 1.5, tohum: 4 }));
    expect(varsayilan).toContain('hiz');
    expect(varsayilan).toContain('zirve');
    expect(idler(psoUret({ yuzey: 3, w: 0.7, c2: 1.5, tohum: 6 }))).toContain('takildi');
    // Bir parçacık başlangıçta zirvenin yakınındaysa bitiş ayrı anlatılır.
    expect(son(psoUret({ yuzey: 1, w: 0.7, c2: 1.5, tohum: 5 }))?.id).toBe('bastan');
    expect(psoUret({ yuzey: 3, w: 1.1, c2: 1.5, tohum: 4 }).uyari).toBe('savrulma');
    expect(psoUret({ yuzey: 3, w: 0.7, c2: 0, tohum: 4 }).uyari).toBe('yalniz');
  });
});

describe('yapay arı kolonisi', () => {
  it('aynı tohumla aynı sonuç; kaynaklar alanda kalır; en iyi kaynak hiç düşmez', () => {
    const a = ariKolonisi('iki', 10, 1);
    expect(ariKolonisi('iki', 10, 1)).toEqual(a);
    expect(a.turlar).toHaveLength(ARI.tur);
    let onceki = a.baslangic.enIyiDeger;
    for (const t of a.turlar) {
      expect(t.kaynaklar.every(alandaMi)).toBe(true);
      expect(t.enIyiDeger).toBeGreaterThanOrEqual(onceki);
      onceki = t.enIyiDeger;
    }
  });

  it('kaşif yalnızca sayaç sınırı aşınca çıkar ve terk edilen kaynağın sayacı sıfırlanır', () => {
    for (const limit of [0, 3, 10]) {
      const { turlar } = ariKolonisi('cok', limit, 7);
      for (const t of turlar) {
        if (t.kasif) expect(t.deneme[t.kasif.sira]).toBe(0);
        // Kaşif çıkmadıysa hiçbir sayaç sınırı aşmamıştır.
        else expect(Math.max(...t.deneme)).toBeLessThanOrEqual(limit);
      }
    }
  });

  it('işçinin adayı tek eksende değişir; kabul edilen aday daha yüksektir', () => {
    const { isciler } = ariKolonisi('iki', 10, 1);
    expect(isciler).toHaveLength(ARI.kaynak);
    for (const a of isciler) {
      expect(a.aday.x === a.once.x || a.aday.y === a.once.y).toBe(true);
      const fark = yukseklik('iki', a.aday.x, a.aday.y) - yukseklik('iki', a.once.x, a.once.y);
      expect(fark > 0).toBe(a.kabul);
    }
  });

  it('gözcü olasılıkları toplamı 1 ve yükseklikle orantılı', () => {
    const { olasiliklar, isciSonrasi } = ariKolonisi('iki', 10, 1);
    expect(olasiliklar.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const toplam = isciSonrasi.reduce((t, k) => t + yukseklik('iki', k.x, k.y), 0);
    isciSonrasi.forEach((k, i) => expect(olasiliklar[i]).toBeCloseTo(yukseklik('iki', k.x, k.y) / toplam, 12));
  });

  it('rulet, sayının düştüğü dilimi seçer', () => {
    // Çözümlü sorudaki gibi: 0,2, 0,3 ve 0,5 dilimleri; 0,45 ikinci dilime düşer.
    const p = [0.2, 0.3, 0.5];
    expect(rulet(p, 0.45)).toBe(1);
    expect(rulet(p, 0)).toBe(0);
    expect(rulet(p, 0.1999)).toBe(0);
    expect(rulet(p, 0.2)).toBe(1);
    expect(rulet(p, 0.5)).toBe(2);
    expect(rulet(p, 0.9999)).toBe(2);
    // Toplam 1'e varmazsa son dilim.
    expect(rulet([0.3, 0.3], 0.9)).toBe(1);
  });

  it('varsayılan denemede kaşif çıkar ve zirve bulunur; başka tohumda yerel tepede kalır; uyarılar', () => {
    const varsayilan = idler(ariUret({ yuzey: 2, limit: 10, tohum: 1 }));
    expect(varsayilan).toContain('gozcu');
    expect(varsayilan).toContain('kasif');
    expect(varsayilan).toContain('zirve');
    expect(idler(ariUret({ yuzey: 2, limit: 10, tohum: 11 }))).toContain('takildi');
    expect(idler(ariUret({ yuzey: 2, limit: 10, tohum: 5 }))).toContain('yaklasti');
    expect(ariUret({ yuzey: 2, limit: 1, tohum: 1 }).uyari).toBe('sabirsiz');
    expect(ariUret({ yuzey: 2, limit: 45, tohum: 1 }).uyari).toBe('inatci');
  });
});

describe('gri kurt', () => {
  it('aynı tohumla aynı sonuç; kurtlar alanda kalır; liderler sıralı ve alfa hiç düşmez', () => {
    const a = griKurt('cok', 2, 1);
    expect(griKurt('cok', 2, 1)).toEqual(a);
    expect(a.turlar).toHaveLength(KURT.tur);
    let onceki = a.baslangic.liderDegerleri[0] ?? 0;
    for (const t of a.turlar) {
      expect(t.konumlar.every(alandaMi)).toBe(true);
      expect(t.liderler).toHaveLength(3);
      const [alfa = 0, beta = 0, delta = 0] = t.liderDegerleri;
      expect(alfa).toBeGreaterThanOrEqual(beta);
      expect(beta).toBeGreaterThanOrEqual(delta);
      expect(alfa).toBeGreaterThanOrEqual(onceki);
      onceki = alfa;
      t.liderler.forEach((l, i) => expect(t.liderDegerleri[i]).toBeCloseTo(yukseklik('cok', l.x, l.y), 12));
    }
  });

  it('a turdan tura doğrusal iner', () => {
    const { turlar } = griKurt('cok', 3, 1);
    expect(turlar[0]?.a).toBe(3);
    expect(turlar[20]?.a).toBeCloseTo(1.5, 12);
    expect(turlar.at(-1)?.a).toBeCloseTo(3 / KURT.tur, 12);
  });

  it('kuşatmada yeni yer üç tahminin ortalaması; anlatılan kurdun tahminleri haritada', () => {
    const { ayrinti } = griKurt('cok', 2, 1);
    const t = ayrinti?.tahminler ?? [];
    expect(t).toHaveLength(3);
    expect(t.every(alandaMi)).toBe(true);
    // a büyükken hiçbir kurdun tahminleri haritaya sığmayabilir; o zaman ilk kurt anlatılır.
    for (const tohum of TOHUMLAR) {
      const d = griKurt('cok', 4, tohum).ayrinti;
      if (d && !d.tahminler.every(alandaMi)) expect(d.kurt).toBe(0);
    }
    const ort = (e: 'x' | 'y') => Math.min(ALAN.max, Math.max(ALAN.min, t.reduce((s, k) => s + k[e], 0) / 3));
    expect(ayrinti?.sonra.x).toBeCloseTo(ort('x'), 12);
    expect(ayrinti?.sonra.y).toBeCloseTo(ort('y'), 12);
  });

  it('varsayılan denemede zirve bulunur; başka tohumda yerel tepede kalır; uyarılar', () => {
    const varsayilan = idler(kurtUret({ yuzey: 3, a0: 2, tohum: 1 }));
    expect(varsayilan).toContain('kusatma');
    expect(varsayilan).toContain('zirve');
    expect(idler(kurtUret({ yuzey: 3, a0: 2, tohum: 4 }))).toContain('takildi');
    expect(kurtUret({ yuzey: 3, a0: 0.5, tohum: 1 }).uyari).toBe('erken');
    expect(kurtUret({ yuzey: 3, a0: 3.5, tohum: 1 }).uyari).toBe('savruk');
  });
});
