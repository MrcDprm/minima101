import { tohumluUretec } from './rastgele.ts';

// Gezgin satıcı ve karınca kolonisi konularının ortak problemi: 10 il, her birini bir kez gezip başa dönen en kısa tur.
// Konumlar kilometre cinsinden düz bir haritada: x = (boylam − 26) · 86,5, y = (42 − enlem) · 111. 39. enlemde
// bir boylam derecesi yaklaşık 86,5 km, bir enlem derecesi 111 km'dir. Uzaklık bu düzlemde kuş uçuşu ölçülür.
export const SEHIRLER = [
  { id: 'ist', x: 258, y: 110 },
  { id: 'izm', x: 99, y: 397 },
  { id: 'ant', x: 407, y: 567 },
  { id: 'ank', x: 593, y: 230 },
  { id: 'kay', x: 821, y: 363 },
  { id: 'sam', x: 894, y: 79 },
  { id: 'erz', x: 1321, y: 233 },
  { id: 'van', x: 1503, y: 390 },
  { id: 'diy', x: 1230, y: 454 },
  { id: 'gaz', x: 984, y: 547 },
] as const;
export const SEHIR_SAYISI = SEHIRLER.length;

export function uzaklik(a: number, b: number): number {
  const [p, q] = [SEHIRLER[a], SEHIRLER[b]];
  if (!p || !q) throw new RangeError(`Böyle bir şehir yok: ${a}, ${b}`);
  return Math.hypot(p.x - q.x, p.y - q.y);
}

// Turun uzunluğu: ardışık şehirler arası uzaklıklar ve sondan başa dönüş.
export function turUzunlugu(tur: readonly number[]): number {
  let toplam = 0;
  for (let i = 0; i < tur.length; i++) toplam += uzaklik(tur[i] ?? 0, tur[(i + 1) % tur.length] ?? 0);
  return toplam;
}

// En yakın komşu: başlangıçtan çıkıp her seferinde gidilmemiş en yakın şehre geçer. Eşitlikte sırası küçük olan.
export function enYakinKomsu(bas: number): number[] {
  const tur = [bas];
  const gidildi = new Set(tur);
  while (tur.length < SEHIR_SAYISI) {
    const simdi = tur[tur.length - 1] ?? bas;
    let enIyi = -1;
    for (let j = 0; j < SEHIR_SAYISI; j++) {
      if (gidildi.has(j)) continue;
      if (enIyi < 0 || uzaklik(simdi, j) < uzaklik(simdi, enIyi)) enIyi = j;
    }
    tur.push(enIyi);
    gidildi.add(enIyi);
  }
  return tur;
}

// 2-opt'un bir adımı: turun i. ile j. şehri arasındaki parça ters çevrilir. Böylece iki kenar silinir, yerine iki
// yeni kenar gelir: (tur[i−1], tur[j]) ve (tur[i], tur[j+1]). Kesişen iki kenar bu yolla çözülür.
export interface IkiOptAdimi {
  readonly tur: readonly number[];
  readonly i: number;
  readonly j: number;
  readonly kazanc: number;
}

export function tersCevir(tur: readonly number[], i: number, j: number): number[] {
  return [...tur.slice(0, i), ...tur.slice(i, j + 1).reverse(), ...tur.slice(j + 1)];
}

// 2-opt yerel araması: her turda bütün (i, j) çiftleri denenir, turu en çok kısaltan ters çevirme yapılır. Hiçbiri
// kısaltmıyorsa durur. Başlangıç şehri yerinde kalır, bu yüzden i 1'den başlar. Eşitlikte önce bulunan çift seçilir.
export function ikiOpt(bas: readonly number[]): IkiOptAdimi[] {
  const adimlar: IkiOptAdimi[] = [];
  let tur = [...bas];
  const n = tur.length;
  for (;;) {
    let enIyi: IkiOptAdimi | null = null;
    for (let i = 1; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const [a, b, c, d] = [tur[i - 1] ?? 0, tur[i] ?? 0, tur[j] ?? 0, tur[(j + 1) % n] ?? 0];
        const kazanc = uzaklik(a, b) + uzaklik(c, d) - uzaklik(a, c) - uzaklik(b, d);
        if (kazanc > 1e-9 && (!enIyi || kazanc > enIyi.kazanc)) enIyi = { tur: tersCevir(tur, i, j), i, j, kazanc };
      }
    }
    if (!enIyi) return adimlar;
    adimlar.push(enIyi);
    tur = [...enIyi.tur];
  }
}

// En kısa tur, bütün sıralamalar denenerek: ilk şehir sabit, kalan 9 şehrin 9! = 362 880 sıralaması.
// Her tur iki yönde de sayıldığı için farklı tur sayısı bunun yarısıdır. Sonuç bir kez hesaplanıp saklanır.
let enKisa: { tur: number[]; uzunluk: number } | null = null;
export function enKisaTur(): { tur: readonly number[]; uzunluk: number } {
  if (enKisa) return enKisa;
  const sonuc = { tur: [] as number[], uzunluk: Infinity };
  const tur = [0];
  const kalan = Array.from({ length: SEHIR_SAYISI - 1 }, (_, i) => i + 1);
  const dene = (yol: number) => {
    if (yol >= sonuc.uzunluk) return;
    if (!kalan.length) {
      const toplam = yol + uzaklik(tur[tur.length - 1] ?? 0, 0);
      if (toplam < sonuc.uzunluk) Object.assign(sonuc, { tur: [...tur], uzunluk: toplam });
      return;
    }
    for (let k = 0; k < kalan.length; k++) {
      const s = kalan.splice(k, 1)[0] ?? 0;
      const son = tur[tur.length - 1] ?? 0;
      tur.push(s);
      dene(yol + uzaklik(son, s));
      tur.pop();
      kalan.splice(k, 0, s);
    }
  };
  dene(0);
  enKisa = sonuc;
  return sonuc;
}

// Turu başlangıç şehrinden başlayacak biçimde döndürür; yön değişmez.
export function basaAl(tur: readonly number[], bas: number): number[] {
  const k = tur.indexOf(bas);
  return k < 0 ? [...tur] : [...tur.slice(k), ...tur.slice(0, k)];
}

// İki turun aynı kenarlardan oluşup oluşmadığı; başlangıç ve yön önemli değil.
export function ayniTurMu(a: readonly number[], b: readonly number[]): boolean {
  const kenarlar = (t: readonly number[]) =>
    new Set(t.map((s, i) => {
      const u = t[(i + 1) % t.length] ?? 0;
      return s < u ? `${s}-${u}` : `${u}-${s}`;
    }));
  const [ka, kb] = [kenarlar(a), kenarlar(b)];
  return ka.size === kb.size && [...ka].every((k) => kb.has(k));
}

// Karınca kolonisi, Dorigo'nun karınca sistemi. Her turda her şehirden bir karınca çıkar. Karınca bir sonraki
// şehri feromon^alfa · (1 / uzaklık)^beta ile orantılı olasılıkla seçer. Bütün karıncalar turunu bitirince
// feromon (1 − rho) ile çarpılarak buharlaşır, sonra her karınca geçtiği kenarlara 1 / tur uzunluğu kadar bırakır.
// Başlangıç feromonu karınca sayısı bölü en yakın komşu turunun uzunluğudur.
export const KARINCA = { karinca: SEHIR_SAYISI, tur: 20, alfa: 1 } as const;

export interface KarincaTuru {
  readonly turlar: readonly (readonly number[])[];
  readonly uzunluklar: readonly number[];
  // Tur sonundaki feromon, buharlaşma ve bırakılan feromondan sonra.
  readonly feromon: readonly (readonly number[])[];
  readonly enIyi: readonly number[];
  readonly enIyiUzunluk: number;
}

export function secimAgirliklari(simdi: number, gidildi: ReadonlySet<number>, feromon: readonly (readonly number[])[], beta: number): number[] {
  return Array.from({ length: SEHIR_SAYISI }, (_, j) =>
    gidildi.has(j) ? 0 : (feromon[simdi]?.[j] ?? 0) ** KARINCA.alfa * (1 / uzaklik(simdi, j)) ** beta,
  );
}

// Rastgele sayıların sırası: her turda karıncalar sırayla, her karıncada gidilecek her şehir için bir sayı.
export function karincaKolonisi(beta: number, rho: number, tohum: number): { baslangic: number; turlar: KarincaTuru[] } {
  const r = tohumluUretec(tohum);
  const baslangic = KARINCA.karinca / turUzunlugu(enYakinKomsu(0));
  let feromon = Array.from({ length: SEHIR_SAYISI }, () => new Array<number>(SEHIR_SAYISI).fill(baslangic));
  const turlar: KarincaTuru[] = [];
  let enIyi: number[] = [];
  let enIyiUzunluk = Infinity;
  for (let t = 0; t < KARINCA.tur; t++) {
    const karincaTurlari: number[][] = [];
    for (let k = 0; k < KARINCA.karinca; k++) {
      const tur = [k % SEHIR_SAYISI];
      const gidildi = new Set(tur);
      while (tur.length < SEHIR_SAYISI) {
        const simdi = tur[tur.length - 1] ?? 0;
        const agirlik = secimAgirliklari(simdi, gidildi, feromon, beta);
        const toplam = agirlik.reduce((a, b) => a + b, 0);
        const nokta = r.sayi() * toplam;
        let birikim = 0;
        let secilen = -1;
        for (let j = 0; j < SEHIR_SAYISI; j++) {
          if (gidildi.has(j)) continue;
          birikim += agirlik[j] ?? 0;
          secilen = j;
          if (nokta < birikim) break;
        }
        tur.push(secilen);
        gidildi.add(secilen);
      }
      karincaTurlari.push(tur);
    }
    const uzunluklar = karincaTurlari.map(turUzunlugu);
    feromon = feromon.map((satir) => satir.map((f) => f * (1 - rho)));
    karincaTurlari.forEach((tur, k) => {
      const birakilan = 1 / (uzunluklar[k] ?? 1);
      tur.forEach((a, i) => {
        const b = tur[(i + 1) % tur.length] ?? 0;
        (feromon[a] as number[])[b] = (feromon[a]?.[b] ?? 0) + birakilan;
        (feromon[b] as number[])[a] = (feromon[b]?.[a] ?? 0) + birakilan;
      });
      if ((uzunluklar[k] ?? Infinity) < enIyiUzunluk) {
        enIyiUzunluk = uzunluklar[k] ?? Infinity;
        enIyi = tur;
      }
    });
    turlar.push({ turlar: karincaTurlari, uzunluklar, feromon: feromon.map((s) => [...s]), enIyi, enIyiUzunluk });
  }
  return { baslangic, turlar };
}

// Ağ sahnesindeki yerler: kilometre konumları aynı ölçekle sahneye küçültülür, harita bozulmaz. Adın yeri, adlar
// dairelere ve birbirine binmesin diye her şehir için ayrı seçildi; çakışma testi bunu denetler.
const OLCEK = 472 / 1404;
const AD_YERI: Readonly<Record<string, 'ust' | 'alt' | 'sol' | 'sag'>> = {
  ist: 'ust',
  izm: 'alt',
  ant: 'alt',
  ank: 'ust',
  kay: 'ust',
  sam: 'ust',
  erz: 'ust',
  van: 'alt',
  diy: 'alt',
  gaz: 'alt',
};

export const sehirYeri = (i: number): { x: number; y: number } => {
  const s = SEHIRLER[i] ?? SEHIRLER[0];
  return { x: 44 + (s.x - 99) * OLCEK, y: 92 + (s.y - 79) * OLCEK };
};

// Şehir düğümleri: içinde şehrin numarası, yanında adı. Başlangıç şehri pirinç renginde.
export function sehirDugumleri(bas: number | null = null): Record<string, Record<string, number | string>> {
  return Object.fromEntries(
    SEHIRLER.map((s, i) => [`dugum-${s.id}`, { ...sehirYeri(i), deger: i + 1, ad: s.id, yer: AD_YERI[s.id] ?? 'ust', renk: i === bas ? 'pirinc' : '' }]),
  );
}

// Turun kenarları: kenar-t0 ilk şehirden ikinciye, son kenar sondan başa. kapali değilse dönüş kenarı çizilmez.
// vurgu: bu sıradaki kenarlar pirinç renginde ve kalın, örneğin 2-opt'un yeni kenarları.
export function turKenarlari(tur: readonly number[], kapali = true, vurgu: readonly number[] = []): Record<string, Record<string, number | string> | null> {
  const patch: Record<string, Record<string, number | string> | null> = {};
  for (let k = 0; k < SEHIR_SAYISI; k++) {
    const [a, b] = [tur[k], tur[(k + 1) % tur.length]];
    const cizilir = a !== undefined && b !== undefined && (kapali || k < tur.length - 1) && tur.length > 1;
    patch[`kenar-t${k}`] = cizilir
      ? { a: SEHIRLER[a]?.id ?? '', b: SEHIRLER[b]?.id ?? '', w: vurgu.includes(k) ? 2 : 1, renk: vurgu.includes(k) ? 'pirinc' : 'rota', kutu: 0, etkin: 1 }
      : null;
  }
  return patch;
}
