import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import konu from '../icerik/02-arama/kisit-saglama/konu';
import { BOLGELER, kisitBoya, siraGirdisi, siraOf } from '@/lib/kisit';
import { adimAnahtari, girdiUygula, varsayilanGirdi } from '@/lib/konu';
import { konuMetniSemasi } from '@/lib/metin-semasi';
import { tohumluUretec } from '@/lib/rastgele';

const metin = (dil: 'tr' | 'en') =>
  konuMetniSemasi.parse(parse(/^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(new URL(`../icerik/02-arama/kisit-saglama/${dil}.mdx`, import.meta.url), 'utf8'))?.[1] ?? ''));

describe('kısıt sağlamada elle kurulan boyama sırası', () => {
  const g = varsayilanGirdi(konu);

  it('dokunulan bölge sıranın başına geçer, diğerlerinin sırası korunur', () => {
    const yeni = girdiUygula(konu.girdiler, g, kisitBoya('V', 'basa', g));
    const once = siraOf(g);
    expect(siraOf(yeni)).toEqual(['V', ...once.filter((b) => b !== 'V')]);
  });

  it('bilinmeyen bölge ve bozuk sıra hiçbir şeyi bozmaz', () => {
    expect(kisitBoya('XX', 'basa', g)).toEqual({});
    // Aynı bölge iki kez geçen sıra geçersizdir; hazır sıra kullanılır.
    expect(siraOf({ ...g, [siraGirdisi(1)]: g[siraGirdisi(0)]! })).toHaveLength(BOLGELER.length);
  });

  it('rastgele sıralarda ve her renk sayısında adımların iki dilde metni var', () => {
    const [tr, en] = [metin('tr'), metin('en')];
    const u = tohumluUretec(11);
    for (let n = 0; n < 120; n++) {
      const sira = u.karistir(BOLGELER.map((_, i) => i));
      const girdi = { ...g, renk: 2 + (n % 3), ...Object.fromEntries(sira.map((b, i) => [siraGirdisi(i), b])) };
      for (const adim of konu.uret(girdi).timeline.steps) {
        expect(tr.adimlar[adimAnahtari(adim.id)], adim.id).toBeDefined();
        expect(en.adimlar[adimAnahtari(adim.id)], adim.id).toBeDefined();
      }
      expect(() => konu.defter.hesapla(girdi)).not.toThrow();
    }
  });

  it('hazır sıra seçilince sıra o sırayla dolar', () => {
    const yeni = konu.uyarla!(g, { ...g, sira: 2 });
    expect(siraOf(yeni)[0]).toBe('SA');
  });
});
