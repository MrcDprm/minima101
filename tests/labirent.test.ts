import { resolveStates } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import { HUCRE, KOK, SAHNE } from '@/components/sahneler/LabirentSahnesi.tsx';
import { HARITALAR } from '@/lib/arama';
import { YAZILMIS } from '@/lib/katalog';

const labirentKonulari = YAZILMIS.filter((y) => y.konu.sahne.tur === 'labirent');

describe('labirent sahnesi', () => {
  it('bütün haritalar sahneye sığar', () => {
    for (const h of HARITALAR) {
      expect(KOK.x + HUCRE * (h[0]?.length ?? 0)).toBeLessThanOrEqual(SAHNE.genislik);
      expect(KOK.y + HUCRE * h.length).toBeLessThanOrEqual(SAHNE.yukseklik);
    }
  });

  it('ajan, arama problemi ve beş arama konusu labirent sahnesini kullanır', () => {
    expect(labirentKonulari.map((y) => y.konu.slug).sort()).toEqual(['a-yildiz', 'ajan', 'arama-problemi', 'bfs', 'dfs', 'sezgisel', 'uniform-cost']);
  });
});

describe.each(labirentKonulari.map((y) => [y.yol, y] as const))('%s labirenti', (_, { konu }) => {
  it('hücre durumları, o anki hücre ve rota yalnızca duvar olmayan hücrelerde', () => {
    for (let no = 1; no <= HARITALAR.length; no++) {
      const harita = HARITALAR[no - 1]!;
      const acikMi = (r: number, c: number) => {
        const ch = harita[r]?.[c];
        return ch !== undefined && ch !== '#';
      };
      const durumlar = resolveStates(konu.uret({ harita: no }).timeline);
      durumlar.forEach((d, i) => {
        const yer = `harita ${no}, adım ${i + 1}`;
        for (const id of Object.keys(d)) {
          const m = /^c-(\d+)-(\d+)$/.exec(id);
          if (m) expect(acikMi(Number(m[1]), Number(m[2])), `${yer}: ${id}`).toBe(true);
        }
        const simdi = d['simdi'];
        if (simdi) expect(acikMi(Number(simdi['r']), Number(simdi['c'])), `${yer}: simdi`).toBe(true);
      });
      const son = durumlar.at(-1)!;
      const rota = String(son['rota']?.['s'] ?? '')
        .split(' ')
        .map((p) => p.split(',').map(Number) as [number, number]);
      expect(rota[0]).toEqual([0, 0]);
      expect(rota.at(-1)).toEqual([6, 11]);
      for (let k = 1; k < rota.length; k++) {
        const [a, b] = [rota[k - 1]!, rota[k]!];
        expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])).toBe(1);
        expect(acikMi(b[0], b[1])).toBe(true);
      }
    }
  });
});
