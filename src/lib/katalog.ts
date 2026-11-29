import type { Konu } from './konu.ts';
import { konuBul } from './yol.ts';

// Yazılmış konular: icerik/<ünite klasörü>/<konu>/konu.ts. Klasör adı, örneğin 03-ornekten-ogrenmek/gradyan-inisi,
// metin dosyalarının ve defterin yerini de verir.
const moduller = import.meta.glob<{ default: Konu }>('/icerik/*/*/konu.ts', { eager: true });

export interface YazilmisKonu {
  readonly klasor: string;
  readonly yol: string;
  readonly konu: Konu;
}

export const YAZILMIS: readonly YazilmisKonu[] = Object.entries(moduller)
  .map(([dosya, m]) => {
    const klasor = dosya.replace(/^\/icerik\//, '').replace(/\/konu\.ts$/, '');
    return { klasor, yol: `${m.default.unite}/${m.default.slug}`, konu: m.default };
  })
  .sort((a, b) => (konuBul(a.yol)?.levha ?? 0) - (konuBul(b.yol)?.levha ?? 0));

export const yazildiMi = (yol: string): boolean => YAZILMIS.some((y) => y.yol === yol);
