import { resolveStates } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import { donusumOf } from '@/lib/donusum';
import { YAZILMIS } from '@/lib/katalog';
import { girdiUygula, uydur, varsayilanGirdi, type Alet, type Konu } from '@/lib/konu';
import { sahneVerisi } from '@/lib/sahne';

describe('uydur', () => {
  const g = { id: 'lr', min: 0.01, max: 1.1, adim: 0.01, varsayilan: 0.2 };
  it('sınırın dışındaki değeri sınırda durdurur', () => {
    expect(uydur(g, 5)).toBe(1.1);
    expect(uydur(g, -3)).toBe(0.01);
  });
  it('adıma yuvarlar ve kayan nokta artığı bırakmaz', () => {
    expect(uydur(g, 0.123456)).toBe(0.12);
    expect(uydur({ id: 'a', min: -1, max: 1.1, adim: 0.1, varsayilan: 0 }, 0.30000000000000004)).toBe(0.3);
  });
  it('sayı olmayan değerde varsayılana döner', () => {
    expect(uydur(g, Number.NaN)).toBe(0.2);
    expect(uydur(g, Number.POSITIVE_INFINITY)).toBe(0.2);
  });
  it('bilinmeyen girdi adını yok sayar', () => {
    expect(girdiUygula([g], { lr: 0.2 }, { lr: 0.5, baska: 3 })).toEqual({ lr: 0.5 });
  });
});

// Bir aletin girdileri için deneme değerleri: her girdinin uçları ve ara değerleri, ikili aletlerde bütün eşleşmeler.
function denemeler(konu: Konu, alet: Alet): Record<string, number>[] {
  const taban = varsayilanGirdi(konu);
  let sonuc: Record<string, number>[] = [taban];
  for (const id of alet.girdiler) {
    const g = konu.girdiler.find((x) => x.id === id)!;
    const degerler = Array.from({ length: 5 }, (_, k) => uydur(g, g.min + ((g.max - g.min) * k) / 4));
    sonuc = sonuc.flatMap((s) => degerler.map((v) => ({ ...s, [id]: v })));
  }
  return sonuc;
}

const aletliKonular = YAZILMIS.filter((y) => (y.konu.aletler ?? []).length > 0);

describe.each(aletliKonular.map((y) => [y.yol, y.konu] as const))('%s aletleri', (_, konu) => {
  const aletler = konu.aletler ?? [];
  const donusum = donusumOf(sahneVerisi(konu.sahne));

  it('sahnesi tutamaç çizebiliyor ve her aletin girdileri konuda var', () => {
    expect(donusum).not.toBeNull();
    for (const a of aletler) for (const id of a.girdiler) expect(konu.girdiler.map((g) => g.id), `${a.id}: ${id}`).toContain(id);
    expect(new Set(aletler.map((a) => a.id)).size).toBe(aletler.length);
  });

  it.each(aletler.map((a) => [a.id, a] as const))('%s varsayılan girdide en az bir adımda görünür', (_, a) => {
    const durumlar = resolveStates(konu.uret(varsayilanGirdi(konu)).timeline);
    expect(durumlar.some((d) => a.yer(varsayilanGirdi(konu), d) !== null)).toBe(true);
  });

  // Tutamaç bırakıldığı yerde kalmalı: göründüğü noktadan sürüklenmeden bırakılırsa girdiler değişmez,
  // tutamaç da sahnenin içinde durur. Bu, her değer eşleşmesinde ve her adımda denenir.
  it.each(aletler.map((a) => [a.id, a] as const))('%s tutamacı girdinin yerinde ve sahnede', (_, a) => {
    for (const g of denemeler(konu, a)) {
      const durumlar = resolveStates(konu.uret(g).timeline);
      durumlar.forEach((d, i) => {
        const yer = a.yer(g, d);
        if (!yer) return;
        const p = donusum!.ileri(yer);
        const nerede = `${JSON.stringify(g)}, adım ${i + 1}`;
        expect(p.x >= 0 && p.x <= donusum!.genislik && p.y >= 0 && p.y <= donusum!.yukseklik, `${nerede}: (${p.x}, ${p.y})`).toBe(true);
        const c = donusum!.capa(yer);
        const n = donusum!.geri(c.x, c.y);
        const yeni = girdiUygula(konu.girdiler, g, a.tasi(n, g, d));
        for (const id of a.girdiler) expect(yeni[id], `${nerede}: ${id}`).toBeCloseTo(g[id]!, 9);
      });
    }
  });
});
