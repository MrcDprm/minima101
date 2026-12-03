import { describe, expect, it } from 'vitest';
import { alanOf } from '@/components/sahneler/VeriSahnesi.tsx';
import { EKSEN_KAFE, EKSEN_PARK, KAFE, noktalarOf, PARK, yayilmis } from '@/lib/etiketsiz-veri';
import { YAZILMIS } from '@/lib/katalog';
import { varsayilanGirdi } from '@/lib/konu';
import {
  baglantiliGruplar,
  baslangic,
  dbscan,
  dirsek,
  enIyiKmeans,
  enIyiSiluet,
  enYakin,
  enYalniz,
  kareler,
  kmeans,
  siluet,
  siluetNoktasi,
  uzaklik,
  type Nokta,
} from '@/lib/kumeleme';
import { hesapla as dbscanHesapla, uret as dbscanUret, yollarAyrildi, yollarBirlesti } from '../icerik/07-etiketsiz/dbscan/konu';
import { hesapla as etiketsizHesapla } from '../icerik/07-etiketsiz/etiketsiz-veri/konu';
import kmeansKonusu, { hesapla as kmeansHesapla } from '../icerik/07-etiketsiz/k-means/konu';
import ksecimiKonusu, { hesapla as ksecimiHesapla } from '../icerik/07-etiketsiz/k-secimi/konu';

const KAFE_N = noktalarOf(KAFE, {});
const PARK_N = noktalarOf(PARK, {});
const TOHUMLAR = Array.from({ length: 99 }, (_, i) => i + 1);

describe('eşit eksen ölçeği', () => {
  const veriKonulari = YAZILMIS.filter((y) => y.konu.unite === 'etiketsiz' && y.konu.sahne.tur === 'veri');
  it.each(veriKonulari.map((y) => [y.yol, y] as const))('%s: iki eksenin bir birimi aynı sayıda piksel', (_, { konu }) => {
    if (konu.sahne.tur !== 'veri') throw new Error('veri sahnesi değil');
    const v = konu.sahne.veri;
    const a = alanOf(v);
    expect(a.genislik / (v.xMax - v.xMin)).toBeCloseTo(a.yukseklik / (v.yMax - v.yMin), 9);
  });
  it('noktaların sürüklenebildiği sınırlar eksenlerin içinde', () => {
    for (const [k, e] of [
      [KAFE, EKSEN_KAFE],
      [PARK, EKSEN_PARK],
    ] as const) {
      expect(k.sinir.xMin).toBeGreaterThanOrEqual(e.xMin);
      expect(k.sinir.xMax).toBeLessThanOrEqual(e.xMax);
      expect(k.sinir.yMin).toBeGreaterThanOrEqual(e.yMin);
      expect(k.sinir.yMax).toBeLessThanOrEqual(e.yMax);
    }
  });
});

describe('k-means', () => {
  it('başlangıç: rastgele seçim k ayrı nokta; aynı tohum aynı merkezler', () => {
    for (const t of TOHUMLAR) {
      for (const y of ['rastgele', 'arti'] as const) {
        const s = baslangic(KAFE_N, 4, y, t);
        expect(new Set(s).size).toBe(4);
        expect(baslangic(KAFE_N, 4, y, t)).toEqual(s);
      }
    }
  });

  it('k-means++: bütün noktalar aynı yerdeyse de durur', () => {
    const ayni: Nokta[] = Array.from({ length: 5 }, () => [3, 3] as const);
    expect(baslangic(ayni, 3, 'arti', 1)).toHaveLength(3);
    expect(kmeans(ayni, 3, 'arti', 1).kareler).toBe(0);
  });

  it('her tur: atama en yakın merkeze, merkez ortalamaya, toplam hiç artmaz, atamalar değişmeyince durur', () => {
    for (const t of TOHUMLAR) {
      for (const k of [1, 2, 3, 4]) {
        const s = kmeans(KAFE_N, k, t % 2 ? 'rastgele' : 'arti', t);
        expect(s.yakinsadi).toBe(true);
        let onceki = Infinity;
        for (const tur of s.turlar) {
          tur.atama.forEach((c, i) => expect(c).toBe(enYakin(KAFE_N[i]!, tur.once)));
          tur.sonra.forEach((m, c) => {
            const uye = KAFE_N.filter((_, i) => tur.atama[i] === c);
            if (uye.length === 0) return expect(m).toEqual(tur.once[c]);
            expect(m[0]).toBeCloseTo(uye.reduce((a, p) => a + p[0], 0) / uye.length, 12);
            expect(m[1]).toBeCloseTo(uye.reduce((a, p) => a + p[1], 0) / uye.length, 12);
          });
          expect(tur.karelerOnce).toBeLessThanOrEqual(onceki + 1e-9);
          expect(tur.karelerSonra).toBeLessThanOrEqual(tur.karelerOnce + 1e-9);
          onceki = tur.karelerSonra;
        }
        // Durduğunda bir tur daha atama yapılsa hiçbir nokta küme değiştirmez.
        expect(KAFE_N.map((p) => enYakin(p, s.merkezler))).toEqual(s.atama);
        expect(s.kareler).toBeCloseTo(kareler(KAFE_N, s.atama, s.merkezler), 12);
      }
    }
  });

  it('metindeki ölçümler: k = 3 iken 99 tohumun 17si rastgele, 5i k-means++ başlangıcında kötü çözümde kalıyor', () => {
    const en = enIyiKmeans(KAFE_N, 3, 20).kareler;
    const kotu = (y: 'rastgele' | 'arti') => TOHUMLAR.filter((t) => kmeans(KAFE_N, 3, y, t).kareler > en * (1 + 1e-9)).length;
    expect(kotu('rastgele')).toBe(17);
    expect(kotu('arti')).toBe(5);
  });

  it('varsayılan tohum iyi çözümde bitiyor ve birkaç tur sürüyor; 1. tohum rastgele başlangıçta yerel çözümde kalıyor', () => {
    const v = kmeansHesapla({});
    expect(v.iyi).toBe(true);
    expect(v.s.turlar.length).toBeGreaterThanOrEqual(3);
    expect(kmeansHesapla({ tohum: 1 }).iyi).toBe(false);
    const adimlar = kmeansKonusu.uret({ ...varsayilanGirdi(kmeansKonusu), tohum: 1 }).timeline.steps.map((s) => s.id);
    expect(adimlar[adimlar.length - 1]).toBe('yerel');
    expect(kmeansKonusu.uret(varsayilanGirdi(kmeansKonusu)).timeline.steps.at(-1)?.id).toBe('iyi');
  });
});

describe('siluet ve dirsek', () => {
  it('siluet: elle hesaplanan küçük örnek', () => {
    const p: Nokta[] = [
      [0, 0],
      [0, 2],
      [10, 0],
    ];
    const n = siluetNoktasi(p, [0, 0, 1], 0);
    expect(n.a).toBe(2);
    expect(n.b).toBe(10);
    expect(n.s).toBeCloseTo(0.8, 12);
    // Tek noktalı küme ve tek küme: 0.
    expect(siluetNoktasi(p, [0, 0, 1], 2).s).toBe(0);
    expect(siluet(p, [0, 0, 0]).ort).toBe(0);
  });

  it('siluet her noktada −1 ile 1 arasında', () => {
    for (const k of [2, 3, 4, 5, 6, 7, 8]) for (const s of siluet(KAFE_N, enIyiKmeans(KAFE_N, k).atama).s) expect(Math.abs(s)).toBeLessThanOrEqual(1);
  });

  it('dirsek: çözümlü sorudaki örnek k = 3; düz bir çizgide dirsek yok, k = 1', () => {
    expect(dirsek([200, 80, 30, 25, 22])).toBe(3);
    expect(dirsek([50, 40, 30, 20, 10])).toBe(1);
    expect(enIyiSiluet([0.2, 0.5, 0.5, 0.1])).toBe(3);
  });

  it('kafe verisinde dirsek de siluet de k = 3', () => {
    const h = ksecimiHesapla({});
    expect(h.d).toBe(3);
    expect(h.e).toBe(3);
    expect(h.W.every((w, i) => i === 0 || w <= h.W[i - 1]! + 1e-9)).toBe(true);
  });

  it('uyarıdaki ölçüm: yayılım 2,5 ve üstünde siluet k = 2, altında değil', () => {
    const g = ksecimiKonusu.girdiler[0]!;
    for (let s = g.min; s <= g.max + 1e-9; s += g.adim) {
      const h = ksecimiHesapla({ yayilim: s });
      if (s >= 2.5) expect(h.e, String(s)).toBe(2);
      else expect(h.e, String(s)).not.toBe(2);
      expect(Boolean(ksecimiKonusu.uret({ yayilim: s }).uyari)).toBe(s >= 2.5);
    }
  });

  it('yayılım 1 veriyi değiştirmez, öteki gruba ait olmayan nokta hiç kıpırdamaz', () => {
    expect(yayilmis(KAFE, 1)).toEqual(KAFE_N);
    const i = KAFE.grup.indexOf(-1);
    expect(yayilmis(KAFE, 3)[i]).toEqual(KAFE_N[i]);
  });
});

describe('etiketsiz veri', () => {
  it('bağlantılı gruplar: r büyüdükçe grup sayısı artmaz; r = 2 kafede üç grup ve bir yalnız müşteri', () => {
    let onceki = Infinity;
    for (let r = 0.5; r <= 6; r += 0.5) {
      const g = baglantiliGruplar(KAFE_N, r);
      expect(g.sayi).toBeLessThanOrEqual(onceki);
      expect(g.sirali.flat().sort((a, b) => a - b)).toEqual(KAFE_N.map((_, i) => i));
      onceki = g.sayi;
    }
    const g = baglantiliGruplar(KAFE_N, 2);
    expect(g.sirali.map((x) => x.length)).toEqual([8, 8, 8, 1]);
  });

  it('en yalnız müşteri ötekilerden uzak olan 13. müşteri', () => {
    const y = enYalniz(KAFE_N);
    expect(y.i).toBe(KAFE.grup.indexOf(-1));
    for (let i = 0; i < KAFE_N.length; i++) {
      const d = Math.min(...KAFE_N.flatMap((q, j) => (j === i ? [] : [uzaklik(KAFE_N[i]!, q)])));
      expect(d).toBeLessThanOrEqual(y.d + 1e-12);
    }
    expect(etiketsizHesapla({}).yalniz.i).toBe(12);
  });
});

describe('DBSCAN', () => {
  it('çözümlü sorudaki örnek: 1 çekirdek, 0 ve 2 sınır, 6 ve 20 gürültü', () => {
    const p: Nokta[] = [0, 1, 2, 6, 20].map((x) => [x, 0] as const);
    const d = dbscan(p, 1.5, 3);
    expect(d.cekirdek).toEqual([false, true, false, false, false]);
    expect(d.etiket).toEqual([0, 0, 0, -1, -1]);
    expect(d.kumeSayisi).toBe(1);
  });

  it('kümede her çekirdeğin ε komşuları da aynı kümede; gürültü hiçbir çekirdeğin komşusu değil', () => {
    for (const [eps, m] of [
      [16, 3],
      [12, 3],
      [25, 3],
      [16, 5],
      [10, 2],
    ] as const) {
      const d = dbscan(PARK_N, eps, m);
      PARK_N.forEach((p, i) => {
        if (d.cekirdek[i]) PARK_N.forEach((q, j) => uzaklik(p, q) <= eps && expect(d.etiket[j]).toBe(d.etiket[i]));
        if (d.etiket[i] === -1) PARK_N.forEach((q, j) => d.cekirdek[j] && expect(uzaklik(p, q)).toBeGreaterThan(eps));
      });
    }
  });

  it('uyarıdaki iddia: minPts 2 iken kümeler, aralarındaki uzaklık ε geçmeyen noktaları birleştirmekle aynı', () => {
    for (let eps = 4; eps <= 40; eps++) {
      const d = dbscan(PARK_N, eps, 2);
      for (const grup of baglantiliGruplar(PARK_N, eps).sirali) {
        const etiketler = new Set(grup.map((i) => d.etiket[i]));
        expect(etiketler.size, String(eps)).toBe(1);
        expect([...etiketler][0] === -1, String(eps)).toBe(grup.length === 1);
      }
    }
  });

  it('ipucundaki ölçümler: yol üstü aralıklar 6,3 ile 12,2 metre, yollar arası en az 24 metre; minPts 3 iken ε 13 ile 24 arasında iki yol ayrılıyor', () => {
    const ardisik = [0, 15].flatMap((b) => Array.from({ length: 14 }, (_, i) => uzaklik(PARK_N[b + i]!, PARK_N[b + i + 1]!)));
    expect(Math.min(...ardisik)).toBeCloseTo(6.3, 1);
    expect(Math.max(...ardisik)).toBeCloseTo(12.2, 1);
    let ab = Infinity;
    for (let i = 0; i < 15; i++) for (let j = 15; j < 30; j++) ab = Math.min(ab, uzaklik(PARK_N[i]!, PARK_N[j]!));
    expect(Math.round(ab)).toBe(24);
    for (let eps = 4; eps <= 40; eps++) expect(yollarAyrildi(dbscan(PARK_N, eps, 3).etiket), String(eps)).toBe(eps >= 13 && eps <= 24);
    expect(PARK.grup.slice(30)).toEqual([-1, -1, -1]);
  });

  it('varsayılan girdi: iki yol ayrılıyor, k-means birkaç noktayı öteki yola atıyor, anlatılan nokta çekirdek', () => {
    const h = dbscanHesapla({});
    expect(yollarAyrildi(h.d.etiket)).toBe(true);
    expect(h.yanlis).toBeGreaterThan(0);
    expect(h.tur).toBe('cekirdek');
    expect(dbscanHesapla({ nokta: 31 }).tur).toBe('gurultu');
    expect(dbscanHesapla({ nokta: 1 }).tur).toBe('sinir');
  });

  it('tek küme adımı yalnızca iki yol aynı kümeye düşünce seçilir; tek küme bir yol parçasıysa çok küme adımı gelir', () => {
    const son = (g: Record<string, number>) => dbscanUret(g).timeline.steps.at(-1)!.id;
    expect(yollarBirlesti(dbscan(PARK_N, 30, 3).etiket)).toBe(true);
    expect(son({ eps: 30 })).toBe('tek');
    const parcalar: Record<string, number>[] = [{ minPts: 4 }, { eps: 9 }, { eps: 17, minPts: 5 }];
    for (const g of parcalar) {
      const h = dbscanHesapla(g);
      expect(h.d.kumeSayisi, JSON.stringify(g)).toBe(1);
      expect(yollarBirlesti(h.d.etiket), JSON.stringify(g)).toBe(false);
      expect(son(g), JSON.stringify(g)).toBe('cok');
    }
  });
});
