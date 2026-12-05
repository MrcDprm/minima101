import { resolveStates, type Rect } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import { arayaGirer, ayir, etiketHarfleri, etiketKutusu, kutudakiBoy, type CizgiEngeli, type Etiket } from '@/components/sahneler/DuzlemSahnesi.tsx';
import { veriYerlesimi } from '@/components/sahneler/VeriSahnesi.tsx';
import { varsayilanGirdi } from '@/lib/konu';
import { tutamaclarOf, veriKonusu } from './etiket-denetimi';
import { dilMetinleri } from './etiket-metinleri';

// Etiket yerleşiminin hafif engelleri: çizgiler ve hata kareleri. Çakışma testleri bütün girdileri tarar; burada
// yardımcı işlevler ve kural küçük örneklerle, bildirilen durum da sahnenin kendisiyle denenir.

describe('kutudakiBoy', () => {
  const kutu: Rect = { x: 0, y: 0, width: 10, height: 10 };

  it('kutuyu baştan başa geçen yatay çizgide kutunun genişliği kadardır', () => {
    expect(kutudakiBoy(kutu, { x1: -5, y1: 5, x2: 15, y2: 5 })).toBeCloseTo(10);
  });

  it('köşeden köşeye geçen çizgide köşegen kadardır', () => {
    expect(kutudakiBoy(kutu, { x1: -2, y1: -2, x2: 12, y2: 12 })).toBeCloseTo(Math.hypot(10, 10));
  });

  it('kutunun içinde biten çizgide yalnızca içerideki parça sayılır', () => {
    expect(kutudakiBoy(kutu, { x1: -5, y1: 5, x2: 4, y2: 5 })).toBeCloseTo(4);
  });

  it('kutuya girmeyen çizgide sıfırdır', () => {
    expect(kutudakiBoy(kutu, { x1: -5, y1: 12, x2: 15, y2: 12 })).toBe(0);
    expect(kutudakiBoy(kutu, { x1: 11, y1: -5, x2: 20, y2: 30 })).toBe(0);
    expect(kutudakiBoy(kutu, { x1: 3, y1: -9, x2: 3, y2: -1 })).toBe(0);
  });
});

describe('arayaGirer', () => {
  // Çapa sıfır noktasında, etiket yukarıda: bağ çapadan etiketin harflerine 20 birim yukarı çıkar.
  const bag = { x1: 0, y1: 0, x2: 0, y2: -20 };

  it('bağı ortasından kesen çizgi araya girer', () => {
    expect(arayaGirer(bag, { x1: -10, y1: -10, x2: 10, y2: -10 })).toBe(true);
  });

  it('çapadan geçen çizgi, örneğin etiketin kendi doğrusu, araya girmez', () => {
    expect(arayaGirer(bag, { x1: -10, y1: 0, x2: 10, y2: 0 })).toBe(false);
    expect(arayaGirer(bag, { x1: -10, y1: 5, x2: 10, y2: -5 })).toBe(false);
  });

  it('etiketin ötesinden, yanından ya da bağa ulaşmadan geçen çizgi araya girmez', () => {
    expect(arayaGirer(bag, { x1: -10, y1: -25, x2: 10, y2: -25 })).toBe(false);
    expect(arayaGirer(bag, { x1: 2, y1: -30, x2: 2, y2: 10 })).toBe(false);
    expect(arayaGirer(bag, { x1: 3, y1: -10, x2: 10, y2: -10 })).toBe(false);
  });
});

describe('etiketHarfleri', () => {
  const etiket: Etiket = { id: 'cizgi-ici', metin: 'hafta içi', x: 100, y: 50, hiza: 'start', boy: 20 };

  it('her harfe bir kutu verir, boşluğa vermez; kutular soldan sağa dizilir', () => {
    const kutular = etiketHarfleri(etiket);
    expect(kutular).toHaveLength(8);
    expect(kutular[0]!.x).toBe(100);
    kutular.slice(1).forEach((k, i) => expect(k.x).toBeGreaterThanOrEqual(kutular[i]!.x + kutular[i]!.width - 1e-9));
  });

  it('sağa hizalı etiketin son harfi verilen yerde biter, ortalanmış etiket ortadan ikiye bölünür', () => {
    const sag = etiketHarfleri({ ...etiket, hiza: 'end' });
    expect(sag.at(-1)!.x + sag.at(-1)!.width).toBeCloseTo(100);
    const orta = etiketHarfleri({ ...etiket, hiza: 'middle' });
    expect(orta[0]!.x + orta.at(-1)!.x + orta.at(-1)!.width).toBeCloseTo(200);
  });

  it('kısa harf uzun harften alçaktır; sarkan harf taban çizgisinin altına iner, ötekiler inmez', () => {
    const [h, a, g] = etiketHarfleri({ ...etiket, metin: 'hag' });
    expect(a!.y).toBeGreaterThan(h!.y);
    expect(h!.y + h!.height).toBeCloseTo(etiket.y);
    expect(g!.y + g!.height).toBeGreaterThan(etiket.y);
  });

  it('dar harf geniş harften dardır', () => {
    const [i, m] = etiketHarfleri({ ...etiket, metin: 'im' });
    expect(i!.width).toBeLessThan(m!.width / 2);
  });
});

// Harflerin çevresindeki kutu.
function cevre(kutular: readonly Rect[]): Rect {
  const [x0, y0] = [Math.min(...kutular.map((k) => k.x)), Math.min(...kutular.map((k) => k.y))];
  const [x1, y1] = [Math.max(...kutular.map((k) => k.x + k.width)), Math.max(...kutular.map((k) => k.y + k.height))];
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

const kutuUzakligi = (k: Rect, x: number, y: number) =>
  Math.hypot(Math.max(k.x - x, 0, x - k.x - k.width), Math.max(k.y - y, 0, y - k.y - k.height));

const ortakAlan = (p: Rect, q: Rect) =>
  Math.max(0, Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y));

describe('ayir ve hafif engeller', () => {
  // Tek çapalı bir etiket; hafif engel yokken çapanın sağ üstüne yazılır.
  const capa = { x: 200, y: 150, r: 10, yon: [1, -1] as const };
  const etiket: Etiket = { id: 'cizgi-model', metin: 'model', x: 0, y: 0, hiza: 'start', boy: 15, capalar: [capa] };
  const ilk = ayir([etiket])[0]!;
  const uzaklik = (e: Etiket) => kutuUzakligi(etiketKutusu(e), capa.x, capa.y);

  it('ilk yerine kare düşen etiket, kareye değmeyen ve çapasına yakın bir yere geçer', () => {
    const k = etiketKutusu(ilk);
    const kare: Rect = { x: k.x - 2, y: k.y - 2, width: k.width + 4, height: k.height + 4 };
    const e = ayir([etiket], [], { zeminler: [kare] })[0]!;
    expect(etiketHarfleri(e).every((h) => ortakAlan(h, kare) === 0)).toBe(true);
    expect(uzaklik(e)).toBeLessThanOrEqual(uzaklik(ilk) + etiket.boy / 2);
  });

  it('harflerinin üstünden çizgi geçen etiket, çizginin değmediği ve çapasına yakın bir yere geçer', () => {
    const cizgi = { x1: 100, y1: ilk.y - 4, x2: 300, y2: ilk.y - 4 };
    expect(etiketHarfleri(ilk).some((h) => kutudakiBoy(h, cizgi) > 0)).toBe(true);
    const e = ayir([etiket], [], { cizgiler: [cizgi] })[0]!;
    expect(etiketHarfleri(e).every((h) => kutudakiBoy(h, cizgi) === 0)).toBe(true);
    expect(uzaklik(e)).toBeLessThanOrEqual(uzaklik(ilk) + etiket.boy / 2);
  });

  it('kareden kaçmak için çapasından uzaklaşmaz: kareye daha az değen yer ancak uzaktaysa yerinde kalır', () => {
    const kare: Rect = { x: capa.x - 80, y: capa.y - 80, width: 160, height: 160 };
    expect(ayir([etiket], [], { zeminler: [kare] })[0]).toEqual(ilk);
  });

  it('kareden kurtulmak için çizginin üstüne geçmez', () => {
    // İlk yerin son harfine kenarından değen bir kare. Öteki yakın yerlerin harflerinden çizgi geçer: ilk yerin
    // satırıyla çapa arası dışında her satırdan yatay bir çizgi, soldaki yerden de dikey bir çizgi.
    const harfler = etiketHarfleri(ilk);
    const son = harfler.at(-1)!;
    const kare: Rect = { x: son.x + son.width - 0.1, y: son.y + son.height - 0.5, width: 40, height: 40 };
    const ust = Math.min(...harfler.map((h) => h.y));
    const cizgiler: CizgiEngeli[] = [{ x1: capa.x - 30, y1: 0, x2: capa.x - 30, y2: 336 }];
    for (let y = 60; y <= 260; y += 3) if (y < ust - 1 || y > capa.y + 1) cizgiler.push({ x1: 0, y1: y, x2: 560, y2: y });
    expect(harfler.some((h) => ortakAlan(h, kare) > 0)).toBe(true);
    expect(cizgiler.every((c) => harfler.every((h) => kutudakiBoy(h, c) === 0))).toBe(true);
    expect(ayir([etiket], [], { zeminler: [kare], cizgiler })[0]).toEqual(ilk);
  });
});

describe('çapasız etiket ve hafif engeller', () => {
  // Bir bölgenin adı gibi çapası olmayan bir etiket. Öteki yerleri kendi yerinin bir ve iki satır üstü ve altı,
  // sonra iki yanıdır.
  const serbest: Etiket = { id: 'yazi-bolge', metin: 'bölge', x: 300, y: 200, hiza: 'middle', boy: 15 };
  const satir = serbest.boy * 1.35;

  it('kendi yerine yazıldıysa üstünden çizgi geçse de yerinde kalır: öteki yerleri yarım boydan uzaktır', () => {
    const cizgi = { x1: 250, y1: 196, x2: 350, y2: 196 };
    expect(etiketHarfleri(serbest).some((h) => kutudakiBoy(h, cizgi) > 0)).toBe(true);
    expect(ayir([serbest], [], { cizgiler: [cizgi] })[0]).toEqual(ayir([serbest])[0]);
  });

  it('ilk turda kendi yeri doluysa, ikinci turda yakındaki temiz yere geçer', () => {
    // Kendi yerinde bir engel var; ilk tur etiketi bir satır yukarı yazar. Oradan bir çizgi geçer; kendi yerinin
    // bir satır altı boştur ve kendi yerine, yukarıdaki yer kadar yakındır.
    const engeller = [{ kutu: etiketKutusu(serbest) }];
    const cizgi = { x1: 250, y1: 175, x2: 350, y2: 175 };
    expect(ayir([serbest], engeller)[0]!.y).toBeCloseTo(serbest.y - satir);
    expect(ayir([serbest], engeller, { cizgiler: [cizgi] })[0]!.y).toBeCloseTo(serbest.y + satir);
  });
});

describe('bildirilen durum', () => {
  it('çok değişkenli regresyonda hafta içi etiketine çizgi değmez, siyah doğrusuyla arasına da sarı doğru girmez', () => {
    const { konu, klasor, tanim } = veriKonusu('ornekten-ogrenmek/cok-degiskenli-regresyon');
    const girdi = varsayilanGirdi(konu);
    let denenen = 0;
    for (const dar of [false, true]) {
      resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
        const yer = `${dar ? 'telefon' : 'geniş'}, adım ${i + 1}`;
        const y = veriYerlesimi(tanim, d, dilMetinleri(klasor, 'tr'), { ...d['deger'], ...d['hesap'] }, 'tr', dar, tutamaclarOf(konu, girdi, d));
        const etiket = y.etiketler.find((e) => e.id === 'cizgi-ici');
        if (!etiket) return;
        denenen++;
        const harfler = etiketHarfleri(etiket);
        for (const c of y.cizgiEngelleri) expect(harfler.map((k) => kutudakiBoy(k, c)).every((b) => b === 0), yer).toBe(true);
        // Etiketin en yakın çapası, siyah doğrunun üstünde; oradan harflere çekilen bağı hiçbir çizgi kesmez.
        const k = cevre(harfler);
        const capa = [...(etiket.capalar ?? [])].sort((p, q) => kutuUzakligi(k, p.x, p.y) - kutuUzakligi(k, q.x, q.y))[0]!;
        const bag = { x1: capa.x, y1: capa.y, x2: Math.min(Math.max(capa.x, k.x), k.x + k.width), y2: Math.min(Math.max(capa.y, k.y), k.y + k.height) };
        expect(y.cizgiEngelleri.some((c) => arayaGirer(bag, c)), yer).toBe(false);
      });
    }
    expect(denenen).toBeGreaterThan(0);
  });
});
