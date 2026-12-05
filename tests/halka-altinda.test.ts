import { resolveStates, type Rect } from '@root101/cekirdek';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { halkaAltinda } from '@/components/sahneler/DuzlemSahnesi.tsx';
import VeriSahnesi, { veriYerlesimi } from '@/components/sahneler/VeriSahnesi.tsx';
import type { TutamacYeri } from '@/lib/donusum';
import { varsayilanGirdi } from '@/lib/konu';
import { halkaOf, KALABALIK } from '@/lib/tutamac';
import { tutamaclarOf, veriKonusu } from './etiket-denetimi';
import { dilMetinleri } from './etiket-metinleri';

// Tutamaç halkasının altında kalan sabit yazı. Çakışma testleri bütün girdileri tarar; burada kural küçük
// örneklerle, bildirilen durum da sahnenin kendisiyle denenir.

describe('halkaAltinda', () => {
  const yazi: Rect = { x: 100, y: 100, width: 20, height: 12 };
  const r = halkaOf(true);
  const halka = (x: number, y: number): TutamacYeri => ({ x, y, cx: x, cy: y });

  it('halkanın bindiği yazı soluklaşır', () => {
    expect(halkaAltinda(yazi, [halka(110, 106)], true)).toBe(true);
    expect(halkaAltinda(yazi, [halka(110, 112 + r - 2)], true)).toBe(true);
  });

  it('halkanın değmediği yazı olduğu gibi kalır', () => {
    expect(halkaAltinda(yazi, [halka(110, 112 + r + 3)], true)).toBe(false);
    expect(halkaAltinda(yazi, [], true)).toBe(false);
  });

  it('kutunun köşesine sürtünen halka yazıyı soluklaştırmaz, harflere giren halka soluklaştırır', () => {
    // Halkanın ortası kutunun sağ alt köşesinin çaprazında; derinlik, halkanın dış kenarının kutuya girdiği kadardır.
    const koseden = (derinlik: number) => {
      const a = (r + 1 - derinlik) / Math.SQRT2;
      return halka(120 + a, 112 + a);
    };
    expect(halkaAltinda(yazi, [koseden(0.5)], true)).toBe(false);
    expect(halkaAltinda(yazi, [koseden(2)], true)).toBe(true);
  });

  it('kutu tutamacı yazıyı soluklaştırmaz', () => {
    expect(halkaAltinda(yazi, [{ ...halka(110, 106), genislik: 30, yukseklik: 20 }], true)).toBe(false);
  });

  it('halkalar kalabalıksa, yani zaten soluk çiziliyorsa, yazı soluklaşmaz', () => {
    const uzaktakiler = Array.from({ length: KALABALIK }, (_, i) => halka(400 + i * 40, 300));
    expect(halkaAltinda(yazi, [halka(110, 106), ...uzaktakiler.slice(1)], true)).toBe(true);
    expect(halkaAltinda(yazi, [halka(110, 106), ...uzaktakiler], true)).toBe(false);
  });
});

describe('bildirilen durum: doğrusal regresyonda b sıfırken, telefonda', () => {
  const { konu, klasor, tanim } = veriKonusu('ornekten-ogrenmek/dogrusal-regresyon');
  const girdi = { ...varsayilanGirdi(konu), b: 0 };
  const d = resolveStates(konu.uret(girdi).timeline)[3]!;
  const [metinler, degerler, tutamaclar] = [dilMetinleri(klasor, 'tr'), { ...d['deger'], ...d['hesap'] }, tutamaclarOf(konu, girdi, d)];

  it('halka eksenin başındaki iki 0 çentiğini soluklaştırır, ötekileri değil', () => {
    const y = veriYerlesimi(tanim, d, metinler, degerler, 'tr', true, tutamaclar);
    const soluklar = [...y.xCentikleri, ...y.yCentikleri].filter((c) => c.soluk).map((c) => c.metin);
    expect(soluklar).toEqual(['0', '0']);
  });

  it('soluklaşan iki 0 sahnede halka-altinda sınıfıyla çizilir', () => {
    const html = renderToStaticMarkup(
      createElement(VeriSahnesi, { veri: tanim, frame: d, baslik: 'sahne', etiketler: metinler, degerler, dil: 'tr', dar: true, tutamaclar }),
    );
    const yazilar = [...html.matchAll(/<text [^>]*class="([^"]*)"[^>]*>([^<]*)<\/text>/g)];
    const soluklar = yazilar.filter(([, sinif]) => sinif!.split(' ').includes('halka-altinda')).map(([, , metin]) => metin);
    expect(soluklar).toEqual(['0', '0']);
  });
});

describe('noktaları eksenin üstünde dizili sahne', () => {
  it('kernel konusunda yalnızca halkanın bindiği sayılar soluklaşır; sayıların çoğu halka altındaysa hiçbiri soluklaşmaz', () => {
    const { konu, klasor, tanim } = veriKonusu('siniflandirma/kernel');
    const girdi = varsayilanGirdi(konu);
    const d = resolveStates(konu.uret(girdi).timeline)[0]!;
    const soluklar = (dar: boolean) =>
      veriYerlesimi(tanim, d, dilMetinleri(klasor, 'tr'), { ...d['deger'], ...d['hesap'] }, 'tr', dar, tutamaclarOf(konu, girdi, d))
        .xCentikleri.filter((c) => c.soluk)
        .map((c) => c.metin);
    expect(soluklar(false)).toEqual(['16', '32']);
    expect(soluklar(true)).toEqual([]);
  });
});
