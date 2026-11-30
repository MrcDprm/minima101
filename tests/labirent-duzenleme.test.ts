import { resolveStates } from '@root101/cekirdek';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { YAZILMIS } from '@/lib/katalog';
import { adimAnahtari, girdiUygula, varsayilanGirdi } from '@/lib/konu';
import { haritaOf, hucreId, labirentBoya, SATIR, SUTUN } from '@/lib/labirent-girdisi';
import { konuMetniSemasi } from '@/lib/metin-semasi';
import { tohumluUretec } from '@/lib/rastgele';

const labirentler = YAZILMIS.filter((y) => y.konu.sahne.tur === 'labirent');

const metinOf = (klasor: string, dil: 'tr' | 'en') => {
  const ham = readFileSync(new URL(`../icerik/${klasor}/${dil}.mdx`, import.meta.url), 'utf8');
  return konuMetniSemasi.parse(parse(/^---\r?\n([\s\S]*?)\r?\n---/.exec(ham)?.[1] ?? ''));
};

// Kullanıcının çizebileceği labirentler: rastgele duvar ve çamur, rastgele başlangıç ve hedef, hedefi duvarla
// kapatılmış bir labirent ve bütünüyle duvar olan bir labirent.
function cizimler(taban: Record<string, number>): Record<string, number>[] {
  const u = tohumluUretec(7);
  const out: Record<string, number>[] = [];
  for (let n = 0; n < 25; n++) {
    const g = { ...taban };
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) g[hucreId(r, c)] = u.sayi() < 0.3 ? 2 : u.sayi() < 0.2 ? 1 : 0;
    [g['sr'], g['sc'], g['gr'], g['gc']] = [u.tamsayi(0, SATIR - 1), u.tamsayi(0, SUTUN - 1), u.tamsayi(0, SATIR - 1), u.tamsayi(0, SUTUN - 1)];
    out.push(g);
  }
  const kapali: Record<string, number> = { ...taban, gr: 3, gc: 6 };
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) kapali[hucreId(3 + dr!, 6 + dc!)] = 2;
  out.push(kapali);
  const dolu = { ...taban };
  for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) dolu[hucreId(r, c)] = 2;
  out.push(dolu);
  return out;
}

describe.each(labirentler.map((y) => [y.yol, y] as const))('%s elle çizilen labirentte', (_, { konu, klasor }) => {
  const tr = metinOf(klasor, 'tr');
  const en = metinOf(klasor, 'en');

  it('her labirentte hata vermez, her adımın iki dilde metni var, sahnedeki harita girdilerle aynı', () => {
    for (const g of cizimler(varsayilanGirdi(konu))) {
      const durumlar = resolveStates(konu.uret(g).timeline);
      for (const adim of konu.uret(g).timeline.steps) {
        expect(tr.adimlar[adimAnahtari(adim.id)], adim.id).toBeDefined();
        expect(en.adimlar[adimAnahtari(adim.id)], adim.id).toBeDefined();
      }
      const harita = haritaOf(g, 1);
      expect(harita.join('').split('S').length - 1).toBe(1);
      expect(harita.join('').split('G').length - 1).toBe(1);
      expect(durumlar.at(-1)?.['harita']?.['s']).toBe(harita.join('|'));
    }
  });

  it('hedefi kapalı labirentte yol çizilmez ve yolun olmadığı söylenir', () => {
    const kapali = cizimler(varsayilanGirdi(konu)).at(-2)!;
    const adimlar = konu.uret(kapali).timeline.steps.map((s) => adimAnahtari(s.id));
    expect(adimlar.some((a) => a === 'yolyok' || a === 'takildi')).toBe(true);
    expect(adimlar).not.toContain('yol');
  });

  it('defter hesabı elle çizilen labirentte de çalışır', () => {
    for (const g of cizimler(varsayilanGirdi(konu))) expect(() => konu.defter.hesapla(g)).not.toThrow();
  });
});

describe('labirent kalemi', () => {
  const konu = labirentler[0]!.konu;
  const g = varsayilanGirdi(konu);
  it('başlangıç ve hedef duvarla örtülmez, ikisi aynı hücreye konmaz', () => {
    expect(labirentBoya(`${g['sr']},${g['sc']}`, 'duvar', g)).toEqual({});
    expect(labirentBoya(`${g['gr']},${g['gc']}`, 'baslangic', g)).toEqual({});
    expect(labirentBoya(`${g['sr']},${g['sc']}`, 'hedef', g)).toEqual({});
  });
  it('başlangıç bir duvarın üstüne taşınınca o hücre açılır', () => {
    const duvarli = { ...g, [hucreId(3, 3)]: 2 };
    const yeni = girdiUygula(konu.girdiler, duvarli, labirentBoya('3,3', 'baslangic', duvarli));
    expect(haritaOf(yeni, 1)[3]?.[3]).toBe('S');
    expect(yeni[hucreId(3, 3)]).toBe(0);
  });
  it('ızgaranın dışındaki ya da bozuk hedef hiçbir şeyi değiştirmez', () => {
    expect(labirentBoya('9,40', 'duvar', g)).toEqual({});
    expect(labirentBoya('abc', 'duvar', g)).toEqual({});
    expect(labirentBoya('1,1', 'bilinmeyen', g)).toEqual({});
  });
  it('hazır harita seçilince hücreler o haritadan dolar', () => {
    const cizili = { ...g, [hucreId(0, 5)]: 2 };
    const yeni = konu.uyarla!(cizili, { ...cizili, harita: 3 });
    expect(haritaOf(yeni, 1).join('|')).toBe(haritaOf({ harita: 3 }, 3).join('|'));
  });
});
