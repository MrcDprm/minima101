import { resolveStates, translationDiff } from '@root101/cekirdek';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { doldur, koduDoldur } from '@/lib/bicim';
import { YAZILMIS } from '@/lib/katalog';
import { adimAnahtari, girdiHatasi, varsayilanGirdi, type Konu } from '@/lib/konu';
import { konuMetniSemasi } from '@/lib/metin-semasi';
import { konuBul, YOL } from '@/lib/yol';

// Mobilde kod paneli yatay kaydırma yapmasın diye sitede gösterilen kod satırı bu sınırı geçemez.
// Martian Mono geniş bir yazı tipi: 375 piksel telefonda 38 karakter sığıyor, önizlemede ölçüldü.
const KOD_SATIRI = 38;

function metniOku(klasor: string, dil: string) {
  const ham = readFileSync(new URL(`../icerik/${klasor}/${dil}.mdx`, import.meta.url), 'utf8');
  const on = /^---\r?\n([\s\S]*?)\r?\n---/.exec(ham);
  if (!on?.[1]) throw new Error(`${klasor}/${dil}.mdx: ön bilgi yok`);
  return konuMetniSemasi.parse(parse(on[1]));
}

// Girdilerin uç değerleri: varsayılan, her girdinin tek başına en küçüğü ve en büyüğü, hepsinin birden en küçüğü ve en büyüğü.
function ucGirdiler(konu: Konu): Record<string, number>[] {
  const v = varsayilanGirdi(konu);
  const hepsi = (k: 'min' | 'max') => Object.fromEntries(konu.girdiler.map((g) => [g.id, g[k]]));
  return [v, hepsi('min'), hepsi('max'), ...konu.girdiler.flatMap((g) => [{ ...v, [g.id]: g.min }, { ...v, [g.id]: g.max }])];
}

describe.each(YAZILMIS.map((y) => [y.yol, y] as const))('%s', (_, { klasor, yol, konu }) => {
  const metin = metniOku(klasor, 'tr');

  it('İngilizce metin Türkçeyle aynı yapıda ve eksiksiz', () => {
    expect(translationDiff(metin, metniOku(klasor, 'en'))).toEqual([]);
  });

  it('yolda kayıtlı, ünite sırası tutuyor; ön koşul ve ilgili konular yolda var', () => {
    expect(konuBul(yol)?.sira).toBe(konu.sira);
    for (const b of [...konu.onKosul, ...konu.ilgili]) expect(YOL).toContain(b);
  });

  it('varsayılan girdiler sınırların içinde', () => {
    expect(girdiHatasi(konu, varsayilanGirdi(konu))).toBeNull();
    for (const g of konu.girdiler) expect(metin.girdiler[g.id], `girdi metni yok: ${g.id}`).toBeDefined();
  });

  it('uç girdilerde de her adımın metni var, yerleri doluyor ve sayılar sonlu', () => {
    for (const girdi of ucGirdiler(konu)) {
      const { timeline, uyari } = konu.uret(girdi);
      expect(timeline.steps.length).toBeGreaterThanOrEqual(6);
      expect(timeline.steps.length).toBeLessThanOrEqual(12);
      if (uyari) expect(metin.uyarilar[uyari], `uyarı metni yok: ${uyari}`).toBeDefined();
      const durumlar = resolveStates(timeline);
      timeline.steps.forEach((adim, i) => {
        const yazi = metin.adimlar[adimAnahtari(adim.id)];
        expect(yazi, `adım metni yok: ${adim.id}`).toBeDefined();
        const d = { ...durumlar[i]?.['deger'], ...durumlar[i]?.['hesap'] };
        for (const v of Object.values(d)) if (typeof v === 'number') expect(Number.isNaN(v)).toBe(false);
        for (const s of [yazi?.baslik ?? '', yazi?.metin ?? '', ...metin.hesap]) {
          expect(doldur(s, d, 'tr'), `doldurulmamış yer: ${s}`).not.toMatch(/\{\w+\}/);
        }
      });
    }
  });

  it(`kod satırları ${KOD_SATIRI} karakteri geçmez, işaretli satırlar var`, () => {
    for (const sekme of [konu.kod.sifirdan, konu.kod.kutuphane]) {
      for (const girdi of ucGirdiler(konu)) {
        for (const s of sekme.satirlar) expect(koduDoldur(s, girdi).length, s).toBeLessThanOrEqual(KOD_SATIRI);
      }
      for (const satirlar of Object.values(sekme.isaret)) {
        for (const n of satirlar) expect(sekme.satirlar[n - 1], `satır yok: ${n}`).toBeTruthy();
      }
    }
  });
});
