// Sürü algoritmalarının arandığı iki boyutlu yüzeyler. Her yüzey Gauss tepelerinin toplamıdır; tanım bölgesi iki
// eksende de −5 ile 5 arası. Değerler en yüksek noktadaki değere bölünür: en yüksek nokta tam 1'dir ve yeri
// kesin bilinir. Bu dosya tarayıcıya da gider; eş yükselti bantları ayrı dosyada, yalnızca derlemede hesaplanır.

export type YuzeyAdi = 'tek' | 'iki' | 'cok';
export const YUZEY_ADLARI: readonly YuzeyAdi[] = ['tek', 'iki', 'cok'];

export const ALAN = { min: -5, max: 5 } as const;

export interface Tepe {
  readonly x: number;
  readonly y: number;
  // Tepenin yüksekliği ve genişliği, yani Gauss eğrisinin standart sapması.
  readonly h: number;
  readonly s: number;
}

// Çok tepeli yüzey: 5 x 5 düzenli dizilmiş tepeler, Rastrigin fonksiyonuna benzer. Tepeler (2, −2) noktasına
// yaklaştıkça yükselir; en yüksek tepe orada, komşuları ondan biraz alçak.
const cokTepe = (): Tepe[] =>
  Array.from({ length: 25 }, (_, k) => {
    const x = -4 + 2 * (k % 5);
    const y = -4 + 2 * Math.floor(k / 5);
    return { x, y, h: 0.5 + 0.5 * Math.exp(-((x - 2) ** 2 + (y + 2) ** 2) / 10), s: 0.5 };
  });

export const TEPELER: Readonly<Record<YuzeyAdi, readonly Tepe[]>> = {
  // Tek, geniş bir tepe: her yerden yukarı çıkan yol en yüksek noktaya varır.
  tek: [{ x: 1.5, y: 1, h: 1, s: 2 }],
  // İki tepe: alçağı geniş ve merkeze yakın, aldatıcı; yükseği dar ve köşede.
  iki: [
    { x: -3, y: 2.5, h: 1, s: 1 },
    { x: 1.2, y: -1, h: 0.7, s: 2 },
  ],
  cok: cokTepe(),
};

const ham = (tepeler: readonly Tepe[], x: number, y: number): number =>
  tepeler.reduce((t, p) => t + p.h * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * p.s * p.s)), 0);

// En yüksek noktayı bulur: önce kaba bir ızgarada en yükseği seçer, sonra çevresinde gittikçe incelen
// ızgaralarla yerini daraltır. Izgara değeri tek başına yetmezdi: iki ızgara noktası arasındaki değer
// ızgaradaki en büyük değeri biraz aşabilir ve yüzey 1'in üstüne çıkardı.
function enYuksekNokta(tepeler: readonly Tepe[]): { x: number; y: number; deger: number } {
  let en = { x: 0, y: 0, deger: -Infinity };
  const n = 200;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const x = ALAN.min + ((ALAN.max - ALAN.min) * i) / n;
      const y = ALAN.min + ((ALAN.max - ALAN.min) * j) / n;
      const d = ham(tepeler, x, y);
      if (d > en.deger) en = { x, y, deger: d };
    }
  }
  let adim = (ALAN.max - ALAN.min) / n;
  while (adim > 1e-10) {
    const merkez = en;
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const x = merkez.x + (i * adim) / 2;
        const y = merkez.y + (j * adim) / 2;
        const d = ham(tepeler, x, y);
        if (d > en.deger) en = { x, y, deger: d };
      }
    }
    adim /= 4;
  }
  return en;
}

// En yüksek nokta, yüzey ilk kullanıldığında bir kez aranır ve saklanır. Dosya yüklenirken aranmaz: sahne
// bileşeni her konu sayfasına gider ve yüzeyi kullanmayan sayfalar bu hesabı beklememeli.
const enYuksekler: Partial<Record<YuzeyAdi, { x: number; y: number; deger: number }>> = {};
const enYuksek = (ad: YuzeyAdi) => (enYuksekler[ad] ??= enYuksekNokta(TEPELER[ad]));

// Yüzeyin (x, y) noktasındaki yüksekliği, 0 ile 1 arasında.
export const yukseklik = (ad: YuzeyAdi, x: number, y: number): number => ham(TEPELER[ad], x, y) / enYuksek(ad).deger;

// En yüksek noktanın yeri; orada yükseklik 1.
export const tepeNoktasi = (ad: YuzeyAdi): { x: number; y: number } => ({ x: enYuksek(ad).x, y: enYuksek(ad).y });

// Tanım bölgesinin dışına çıkan bir koordinatı sınıra çeker.
export const alanaSigdir = (v: number): number => Math.min(ALAN.max, Math.max(ALAN.min, v));
