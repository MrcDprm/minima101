import { findOverlaps, outOfView, rectPolygon, resolveStates, strokeParts, type SceneState, type Shape, type Vec2 } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import {
  araziYerlesimi,
  BAYRAK_ETIKETI_BOYU,
  bayrakEtiketiX,
  bayrakYeri,
  BOLGE,
  DAR_PENCERE,
  kameraOf,
  ETIKET_YUKSEKLIGI,
  fonksiyonOf,
  hedefW,
  OK_KAYMASI,
  olcekOf,
  SAHNE,
  TOP_YARICAP,
} from '@/components/sahneler/AraziSahnesi.tsx';
import { araziOrnekle } from '@/lib/arazi';
import { YAZILMIS } from '@/lib/katalog';
import { varsayilanGirdi } from '@/lib/konu';
import { etiketMetinleri } from './etiket-metinleri';

// Yazı genişliği tahmini: 13 piksel italik etiket için karakter başına 0,62 em. Gerçek yazı tipiyle ölçüm
// sahne türleri çoğalınca çekirdeğe taşınacak; bu tahmin bilerek geniş tutuldu.
const yaziDikdortgeni = (ortaX: number, y: number, metin: string, boy = BAYRAK_ETIKETI_BOYU) => {
  const genislik = metin.length * boy * 0.62;
  return { x: ortaX - genislik / 2, y: y - boy, width: genislik, height: boy * 1.3 };
};

const kutu = (b: { x: number; y: number; genislik: number; yukseklik: number }) =>
  rectPolygon({ x: b.x, y: b.y, width: b.genislik, height: b.yukseklik });

const daire = (x: number, y: number, r: number): Vec2[] =>
  Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8)] as Vec2);

const araziKonulari = YAZILMIS.flatMap((y) => (y.konu.sahne.tur === 'arazi' ? [{ ...y, tanim: y.konu.sahne.arazi }] : []));

describe.each(araziKonulari.map((y) => [y.yol, y] as const))('%s sahnesi', (_, { klasor, konu, tanim }) => {
  const arazi = araziOrnekle(tanim);
  const o = olcekOf(arazi);
  const f = fonksiyonOf(arazi);
  const { fx, fy } = bayrakYeri(o, f, hedefW(arazi));
  const metinler = etiketMetinleri(klasor);

  // Varsayılan girdi ve her girdinin uç değerleri ile birkaç ara değer.
  const girdiler = [varsayilanGirdi(konu)];
  for (const g of konu.girdiler) {
    for (let k = 0; k <= 10; k++) girdiler.push({ ...varsayilanGirdi(konu), [g.id]: g.min + ((g.max - g.min) * k) / 10 });
  }

  // Bir adımda çizilen parçaların kapladığı yerler. Bayrağın etiketi verilen x'e ortalanır; null ise yazılmaz.
  function sekillerOf(d: SceneState, dipX: number | null): Shape[] {
    const { merkez, teget, okUcu, isaretler } = araziYerlesimi(o, f, d);
    const sekiller: Shape[] = [];
    if (d['grafik']) sekiller.push({ id: 'grafik', parts: [kutu(BOLGE.grafik)] });
    if (tanim.bayrak !== false) {
      // Top dibe varınca bayrağın yanına gelir; bu sahnenin anlamıdır, top ile bayrak direği çakışabilir.
      sekiller.push({ id: 'bayrak', parts: [rectPolygon({ x: fx - 1, y: fy - 52, width: 29, height: 52 })], allow: ['top'] });
      if (dipX !== null) sekiller.push({ id: 'bayrak-etiketi', parts: [rectPolygon(yaziDikdortgeni(dipX, fy - ETIKET_YUKSEKLIGI, metinler['dip'] ?? ''))] });
    }
    // İşaretli noktaların etiketleri noktanın sol üstünde, sağa hizalı yazılır.
    for (const n of isaretler) {
      if (!n.etiket) continue;
      const metin = metinler[n.etiket] ?? n.etiket;
      const genislik = metin.length * 15 * 0.62;
      const x = n.sag ? n.x + 10 : n.x - 10 - genislik;
      sekiller.push({ id: `etiket-${n.id}`, parts: [rectPolygon({ x, y: n.y - 27, width: genislik, height: 19 })] });
    }
    if (merkez) sekiller.push({ id: 'top', parts: [daire(merkez.x, merkez.y, TOP_YARICAP + 1)] });
    if (teget && okUcu) {
      sekiller.push({
        id: 'ok',
        parts: [...strokeParts([[teget.x1, teget.y1], [teget.x2, teget.y2]], 3), daire(teget.x2, teget.y2, 9), daire(teget.x1, teget.y1, 9)],
      });
    }
    return sekiller;
  }

  it('hiçbir adımda ok, top, bayrak, etiketler ve bölgeler üst üste binmez', () => {
    const dipX = bayrakEtiketiX(fx, metinler['dip'] ?? '', 0, SAHNE.genislik);
    for (const girdi of girdiler) {
      const durumlar = resolveStates(konu.uret(girdi).timeline);
      durumlar.forEach((d, i) => {
        const sekiller = sekillerOf(d, dipX);
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        expect(findOverlaps(sekiller), yer).toEqual([]);
        expect(outOfView(sekiller, SAHNE.genislik, SAHNE.yukseklik), yer).toEqual([]);
      });
    }
  });

  it('telefonda kamera, görünen top, bayrak ve etiketini pencerenin içinde tutar', () => {
    for (const girdi of girdiler) {
      resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        const { merkez, isaretler } = araziYerlesimi(o, f, d);
        const vx = kameraOf(merkez?.x ?? null, isaretler[0]?.x ?? null, fx, tanim.bayrak !== false);
        expect(vx).toBeGreaterThanOrEqual(0);
        expect(vx + DAR_PENCERE.genislik).toBeLessThanOrEqual(SAHNE.genislik);
        if (merkez) {
          expect(merkez.x - TOP_YARICAP, yer).toBeGreaterThanOrEqual(vx);
          expect(merkez.x + TOP_YARICAP, yer).toBeLessThanOrEqual(vx + DAR_PENCERE.genislik);
          expect(merkez.y - TOP_YARICAP, yer).toBeGreaterThanOrEqual(DAR_PENCERE.y);
        }
        if (tanim.bayrak === false || !metinler['dip']) return;
        // Etiket, direk penceredeyse pencerenin içinde yazılır ve hiçbir şeye binmez; direk dışarıdaysa yazılmaz.
        const dipX = bayrakEtiketiX(fx, metinler['dip'], vx, DAR_PENCERE.genislik);
        const direkGorunur = fx >= vx && fx <= vx + DAR_PENCERE.genislik;
        expect(dipX !== null, yer).toBe(direkGorunur);
        if (dipX !== null) {
          const k = yaziDikdortgeni(dipX, fy - ETIKET_YUKSEKLIGI, metinler['dip']);
          expect(k.x, yer).toBeGreaterThanOrEqual(vx);
          expect(k.x + k.width, yer).toBeLessThanOrEqual(vx + DAR_PENCERE.genislik);
          expect(k.y, yer).toBeGreaterThanOrEqual(DAR_PENCERE.y);
        }
        expect(findOverlaps(sekillerOf(d, dipX)), yer).toEqual([]);
      });
    }
  });

  it('ok topun dışında kalacak kadar uzakta', () => {
    expect(OK_KAYMASI - TOP_YARICAP).toBeGreaterThan(8);
  });
});

describe('bayrak etiketinin yeri', () => {
  const metin = 'dip';
  const yarim = yaziDikdortgeni(0, 0, metin).width / 2;

  it('direk penceredeyse etiket direğe ortalanır, pencerenin kenarına yakınsa içeri kayar', () => {
    expect(bayrakEtiketiX(200, metin, 0, 400)).toBe(200);
    expect(bayrakEtiketiX(2, metin, 0, 400)).toBeCloseTo(4 + yarim);
    expect(bayrakEtiketiX(398, metin, 0, 400)).toBeCloseTo(400 - 4 - yarim);
  });

  it('direk pencerenin dışındaysa etiket yazılmaz', () => {
    expect(bayrakEtiketiX(99, metin, 100, 400)).toBeNull();
    expect(bayrakEtiketiX(501, metin, 100, 400)).toBeNull();
  });

  it('pencereden geniş etiket pencerenin ortasına yazılır', () => {
    const uzun = 'a'.repeat(60);
    expect(yaziDikdortgeni(0, 0, uzun).width).toBeGreaterThan(400);
    expect(bayrakEtiketiX(390, uzun, 100, 400)).toBe(300);
  });
});
