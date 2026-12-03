import { describe, expect, it } from 'vitest';
import { GERCEK_GA, gercekEvrim } from '@/lib/genetik';
import { ayniTurMu, basaAl, enKisaTur, enYakinKomsu, ikiOpt, KARINCA, karincaKolonisi, SEHIR_SAYISI, tersCevir, turUzunlugu, uzaklik } from '@/lib/gezgin';
import { agUygunlugu, dogruSayisi, hesapla as agHesapla, uret as agUret } from '../icerik/06-optimizasyon/ga-ile-ag/konu.ts';
import { uret as gezginUret } from '../icerik/06-optimizasyon/gezgin-satici/konu.ts';
import { uret as karincaUret } from '../icerik/06-optimizasyon/karinca-kolonisi/konu.ts';

const permutasyonMu = (t: readonly number[]) => t.length === SEHIR_SAYISI && new Set(t).size === SEHIR_SAYISI;
const idler = (u: { timeline: { steps: readonly { id: string }[] } }) => u.timeline.steps.map((s) => s.id);

describe('gezgin satıcı', () => {
  it('uzaklık simetrik, kendine sıfır; tur uzunluğu dönüş kenarını da sayar', () => {
    expect(uzaklik(0, 5)).toBeCloseTo(uzaklik(5, 0), 12);
    expect(uzaklik(3, 3)).toBe(0);
    expect(turUzunlugu([0, 1, 2])).toBeCloseTo(uzaklik(0, 1) + uzaklik(1, 2) + uzaklik(2, 0), 9);
  });

  it('en yakın komşu her şehre bir kez uğrar ve her adımda gidilmemiş en yakın şehri seçer', () => {
    for (let bas = 0; bas < SEHIR_SAYISI; bas++) {
      const tur = enYakinKomsu(bas);
      expect(permutasyonMu(tur)).toBe(true);
      expect(tur[0]).toBe(bas);
      for (let k = 1; k < tur.length; k++) {
        const simdi = tur[k - 1] ?? 0;
        const kalan = tur.slice(k);
        for (const j of kalan) expect(uzaklik(simdi, tur[k] ?? 0)).toBeLessThanOrEqual(uzaklik(simdi, j));
      }
    }
  });

  it('2-opt her adımda turu kazanç kadar kısaltır, durduğunda kısaltan çift kalmaz', () => {
    for (let bas = 0; bas < SEHIR_SAYISI; bas++) {
      let tur = enYakinKomsu(bas);
      for (const a of ikiOpt(tur)) {
        expect(a.kazanc).toBeGreaterThan(0);
        expect(turUzunlugu(a.tur)).toBeCloseTo(turUzunlugu(tur) - a.kazanc, 9);
        expect(permutasyonMu(a.tur)).toBe(true);
        expect(a.tur[0]).toBe(bas);
        tur = [...a.tur];
      }
      for (let i = 1; i < SEHIR_SAYISI - 1; i++) {
        for (let j = i + 1; j < SEHIR_SAYISI; j++) expect(turUzunlugu(tersCevir(tur, i, j))).toBeGreaterThan(turUzunlugu(tur) - 1e-6);
      }
    }
  });

  it('en kısa tur hiçbir 2-opt sonucundan uzun değil; bazı başlangıçlar yerel en iyide kalır', () => {
    const enKisa = enKisaTur();
    expect(permutasyonMu(enKisa.tur)).toBe(true);
    const sonlar = Array.from({ length: SEHIR_SAYISI }, (_, bas) => {
      const tur = enYakinKomsu(bas);
      return ikiOpt(tur).at(-1)?.tur ?? tur;
    });
    for (const t of sonlar) expect(turUzunlugu(t)).toBeGreaterThanOrEqual(enKisa.uzunluk - 1e-9);
    expect(sonlar.some((t) => ayniTurMu(t, enKisa.tur))).toBe(true);
    expect(sonlar.some((t) => !ayniTurMu(t, enKisa.tur))).toBe(true);
  });

  it('aynı tur başka başlangıçtan ya da ters yönden de aynıdır', () => {
    const t = enYakinKomsu(0);
    expect(ayniTurMu(t, basaAl(t, 4))).toBe(true);
    expect(ayniTurMu(t, [...t].reverse())).toBe(true);
    expect(ayniTurMu(t, tersCevir(t, 2, 5))).toBe(false);
  });

  it('konu: Samsundan en kısa tura, Erzurumdan yerel en iyiye varır', () => {
    const samsun = idler(gezginUret({ bas: 6 }));
    expect(samsun).toContain('eniyi');
    expect(samsun.filter((id) => id.startsWith('iyilestir'))).toHaveLength(2);
    expect(idler(gezginUret({ bas: 7 }))).toContain('yerel');
  });
});

describe('karınca kolonisi', () => {
  it('aynı tohumla aynı sonuç; her karıncanın turu geçerli; feromon simetrik', () => {
    const a = karincaKolonisi(2, 0.5, 1);
    expect(karincaKolonisi(2, 0.5, 1)).toEqual(a);
    expect(a.turlar).toHaveLength(KARINCA.tur);
    for (const t of a.turlar) {
      expect(t.turlar).toHaveLength(KARINCA.karinca);
      t.turlar.forEach((tur, k) => {
        expect(permutasyonMu(tur)).toBe(true);
        expect(tur[0]).toBe(k);
      });
      for (let i = 0; i < SEHIR_SAYISI; i++) for (let j = 0; j < SEHIR_SAYISI; j++) expect(t.feromon[i]?.[j]).toBeCloseTo(t.feromon[j]?.[i] ?? -1, 15);
    }
  });

  it('en iyi tur uzunluğu turdan tura artmaz', () => {
    const { turlar } = karincaKolonisi(1, 0.3, 7);
    for (let t = 1; t < turlar.length; t++) expect(turlar[t]?.enIyiUzunluk).toBeLessThanOrEqual(turlar[t - 1]?.enIyiUzunluk ?? Infinity);
  });

  it('varsayılan denemede en kısa tur bulunur; β sıfırken bulunamaz ve uyarı çıkar', () => {
    expect(idler(karincaUret({ beta: 2, rho: 0.5, tohum: 1 }))).toContain('eniyi');
    const kor = karincaUret({ beta: 0, rho: 0.5, tohum: 1 });
    expect(idler(kor)).toContain('yakin');
    expect(kor.uyari).toBe('kor');
    expect(idler(kor)).toContain('esit');
    expect(idler(kor)).not.toContain('olasilik');
  });
});

describe('ağı genetik algoritmayla eğitmek', () => {
  const kare = (x: number) => x * x;

  it('elitizm: en iyi uygunluk nesilden nesile düşmez, nüfus ve kromozom boyu sabit', () => {
    const { nesiller } = gercekEvrim(3, (k) => -k.reduce((t, x) => t + kare(x - 0.5), 0), 0.3, 0.3, 4);
    expect(nesiller).toHaveLength(GERCEK_GA.nesil + 1);
    let onceki = -Infinity;
    for (const n of nesiller) {
      expect(n).toHaveLength(GERCEK_GA.nufus);
      for (const k of n) expect(k).toHaveLength(3);
      const enIyi = Math.max(...n.map((k) => -k.reduce((t, x) => t + kare(x - 0.5), 0)));
      expect(enIyi).toBeGreaterThanOrEqual(onceki);
      onceki = enIyi;
    }
  });

  it('mutasyon kapalıyken yeni bir sayı doğmaz: her gen başlangıçta aynı sıradaki bir gendir', () => {
    const { nesiller } = gercekEvrim(4, (k) => k[0] ?? 0, 0, 1, 9);
    const ilk = nesiller[0] ?? [];
    for (const k of nesiller.at(-1) ?? []) k.forEach((x, i) => expect(ilk.some((b) => b[i] === x)).toBe(true));
  });

  it('varsayılan denemede ağ XOR u çözer; aynı ayarla başka tohumda çözemeyebilir', () => {
    const h = agHesapla({ oran: 0.2, sapma: 0.5, tohum: 1 });
    expect(h.cozdugu).toBe(34);
    expect(agUygunlugu(h.enIyi(GERCEK_GA.nesil))).toBeGreaterThan(0.9);
    expect(idler(agUret({ oran: 0.2, sapma: 0.5, tohum: 1 }))).toContain('cozdu');
    expect(idler(agUret({ oran: 0.2, sapma: 0.5, tohum: 3 }))).toContain('cozemedi');
  });

  it('önce çözüp sonra bir girdiyi kaybeden deneme öğrendi diye bitmez', () => {
    const g = { oran: 0.05, sapma: 0.1, tohum: 36 };
    const h = agHesapla(g);
    expect(h.cozdugu).toBeGreaterThan(0);
    expect(dogruSayisi(h.enIyi(GERCEK_GA.nesil))).toBeLessThan(4);
    expect(idler(agUret(g))).toContain('kaybetti');
    expect(idler(agUret(g))).not.toContain('cozdu');
  });

  it('mutasyonsuz ve büyük sapmalı denemeler uyarı verir', () => {
    expect(agUret({ oran: 0, sapma: 0.5, tohum: 1 }).uyari).toBe('mutasyonsuz');
    expect(agUret({ oran: 0.2, sapma: 1.8, tohum: 1 }).uyari).toBe('iri');
  });
});
