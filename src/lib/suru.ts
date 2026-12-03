import type { StatePatch } from '@root101/cekirdek';
import { tohumluUretec, type Uretec } from './rastgele.ts';
import { alanaSigdir, ALAN, tepeNoktasi, YUZEY_ADLARI, yukseklik, type YuzeyAdi } from './yuzey.ts';

// Sürü algoritmaları: parçacık sürüsü, yapay arı kolonisi ve gri kurt. Üçü de iki boyutlu yüzeyde en yüksek noktayı
// arar. Rastgele sayılar tohumlu üreteçten, her algoritmada belgelenen sırayla çekilir; defterler aynı sırayı
// Python'da izler.

export interface Konum {
  readonly x: number;
  readonly y: number;
}

// Konudaki yüzey girdisi: 1 tek tepe, 2 iki tepe, 3 çok tepe.
export const yuzeyOf = (g: number | undefined, varsayilan: number): YuzeyAdi =>
  YUZEY_ADLARI[Math.min(3, Math.max(1, Math.round(g ?? varsayilan))) - 1] ?? 'tek';

const rastgeleKonum = (r: Uretec): Konum => ({ x: r.aralik(ALAN.min, ALAN.max), y: r.aralik(ALAN.min, ALAN.max) });

// Değeri en büyük olan sıra; eşitlikte ilki.
export function enBuyukSira(degerler: readonly number[]): number {
  let en = 0;
  degerler.forEach((d, i) => {
    if (d > (degerler[en] ?? -Infinity)) en = i;
  });
  return en;
}

// Bulunan nokta en yüksek noktaya bu kadar yakınsa algoritma zirveyi bulmuş sayılır. Çok tepeli yüzeyde komşu
// tepeler 2 birim uzakta olduğu için bu sınır onları ayırır.
export const ZIRVE_YARICAPI = 0.3;
export const zirvedeMi = (ad: YuzeyAdi, k: Konum): boolean => {
  const t = tepeNoktasi(ad);
  return Math.hypot(k.x - t.x, k.y - t.y) < ZIRVE_YARICAPI;
};

// Noktadan küçük adımlarla yokuş yukarı çıkar ve vardığı tepeyi verir: sekiz yönden en çok yükselteni seçer,
// hiçbiri yükseltmezse adımı yarıya indirir. Adım tepeler arasındaki vadiden çok küçük olduğu için nokta
// bulunduğu tepenin dışına atlamaz.
const YONLER = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
export function tirman(ad: YuzeyAdi, k: Konum): Konum {
  let x = k.x;
  let y = k.y;
  let d = yukseklik(ad, x, y);
  let adim = 0.05;
  // Alanın köşeden köşeye uzunluğu 0,05'lik adımla 300 adımdan kısa; sınır yalnızca güvenlik için.
  for (let n = 0; n < 5000 && adim > 1e-4; n++) {
    let en = { x, y, d };
    for (const [dx, dy] of YONLER) {
      const nx = alanaSigdir(x + dx * adim);
      const ny = alanaSigdir(y + dy * adim);
      const nd = yukseklik(ad, nx, ny);
      if (nd > en.d) en = { x: nx, y: ny, d: nd };
    }
    if (en.d > d) ({ x, y, d } = en);
    else adim /= 2;
  }
  return { x, y };
}

// Aramanın nasıl bittiği. zirve: en iyi nokta zirvenin yakınında, bastan: daha başlangıçta oradaydı, yaklasti:
// en iyi nokta en yüksek tepenin yamacında ama zirveye varılmadı, takildi: en iyi nokta daha alçak bir tepede.
// Hangi tepede olduğu, noktadan yokuş yukarı çıkılarak bulunur.
export type Bitis = 'zirve' | 'bastan' | 'yaklasti' | 'takildi';
export function bitis(ad: YuzeyAdi, baslangic: Konum, enIyiler: readonly Konum[]): { id: Bitis; bulundugu: number } {
  const son = enIyiler.at(-1) ?? baslangic;
  if (zirvedeMi(ad, son)) {
    if (zirvedeMi(ad, baslangic)) return { id: 'bastan', bulundugu: 0 };
    return { id: 'zirve', bulundugu: enIyiler.findIndex((k) => zirvedeMi(ad, k)) + 1 };
  }
  return { id: zirvedeMi(ad, tirman(ad, son)) ? 'yaklasti' : 'takildi', bulundugu: 0 };
}

// ---------------------------------------------------------------------------------------------------------------
// Parçacık sürüsü. Her parçacığın bir hızı vardır; hız, eski hız, parçacığın kendi en iyi noktası ve sürünün en
// iyi noktası yönündeki üç çekimin toplamıdır:
//   v = w v + c1 r1 (p − x) + c2 r2 (g − x),  x = x + v
// Sıra: başlangıçta her parçacık için x, y, vx, vy. Her turda her parçacık için önce x ekseninde r1, r2, sonra
// y ekseninde r1, r2. Bütün parçacıklar yer değiştirdikten sonra kişisel ve sürü en iyileri güncellenir.

export const PSO = { parcacik: 12, tur: 40, c1: 1.5, vmax: 2 } as const;

export interface PsoTuru {
  readonly konumlar: readonly Konum[];
  readonly kisisel: readonly Konum[];
  readonly enIyi: Konum;
  readonly enIyiDeger: number;
}

// İlk turda bir parçacığın hızını oluşturan üç terim, sahnede ayrıntılı anlatılır.
export interface HizAyrintisi {
  readonly parcacik: number;
  readonly once: Konum;
  readonly sonra: Konum;
  readonly atalet: Konum;
  readonly bilissel: Konum;
  readonly sosyal: Konum;
}

export function parcacikSurusu(ad: YuzeyAdi, w: number, c2: number, tohum: number) {
  const r = tohumluUretec(tohum);
  const f = (k: Konum) => yukseklik(ad, k.x, k.y);
  let konumlar: Konum[] = [];
  let hizlar: Konum[] = [];
  for (let i = 0; i < PSO.parcacik; i++) {
    konumlar.push(rastgeleKonum(r));
    hizlar.push({ x: r.aralik(-1, 1), y: r.aralik(-1, 1) });
  }
  let kisisel = [...konumlar];
  let enIyi = kisisel[enBuyukSira(kisisel.map(f))] ?? konumlar[0] ?? { x: 0, y: 0 };
  const baslangic: PsoTuru = { konumlar, kisisel, enIyi, enIyiDeger: f(enIyi) };
  // Ayrıntısı anlatılan parçacık: sürünün en iyisi olmayan ilk parçacık, onda sosyal terim sıfır değildir.
  const anlatilan = Math.max(0, konumlar.findIndex((k) => k !== enIyi));
  let ayrinti: HizAyrintisi | null = null;

  const sinirla = (v: number) => Math.min(PSO.vmax, Math.max(-PSO.vmax, v));
  const turlar: PsoTuru[] = [];
  for (let t = 0; t < PSO.tur; t++) {
    const yeniKonum: Konum[] = [];
    const yeniHiz: Konum[] = [];
    konumlar.forEach((k, i) => {
      const v = hizlar[i] ?? { x: 0, y: 0 };
      const p = kisisel[i] ?? k;
      const terim = (eksen: 'x' | 'y') => {
        const r1 = r.sayi();
        const r2 = r.sayi();
        return { atalet: w * v[eksen], bilissel: PSO.c1 * r1 * (p[eksen] - k[eksen]), sosyal: c2 * r2 * (enIyi[eksen] - k[eksen]) };
      };
      const tx = terim('x');
      const ty = terim('y');
      const hiz = { x: sinirla(tx.atalet + tx.bilissel + tx.sosyal), y: sinirla(ty.atalet + ty.bilissel + ty.sosyal) };
      const sonra = { x: alanaSigdir(k.x + hiz.x), y: alanaSigdir(k.y + hiz.y) };
      if (t === 0 && i === anlatilan) {
        ayrinti = {
          parcacik: i,
          once: k,
          sonra,
          atalet: { x: tx.atalet, y: ty.atalet },
          bilissel: { x: tx.bilissel, y: ty.bilissel },
          sosyal: { x: tx.sosyal, y: ty.sosyal },
        };
      }
      yeniKonum.push(sonra);
      yeniHiz.push(hiz);
    });
    konumlar = yeniKonum;
    hizlar = yeniHiz;
    kisisel = kisisel.map((p, i) => {
      const k = konumlar[i] ?? p;
      return f(k) > f(p) ? k : p;
    });
    const aday = kisisel[enBuyukSira(kisisel.map(f))] ?? enIyi;
    if (f(aday) > f(enIyi)) enIyi = aday;
    turlar.push({ konumlar, kisisel, enIyi, enIyiDeger: f(enIyi) });
  }
  return { baslangic, turlar, ayrinti: ayrinti as HizAyrintisi | null };
}

// ---------------------------------------------------------------------------------------------------------------
// Yapay arı kolonisi. Her kaynak bir konumdur. Her turda üç evre var:
//   İşçi arılar: her kaynak için bir komşu aday üretilir; aday daha yüksekse kaynak oraya taşınır, değilse kaynağın
//   deneme sayacı artar. Aday: rastgele bir eksen j ve başka bir kaynak k seçilir, v_j = x_j + φ (x_j − k_j).
//   Gözcü arılar: kaynak sayısı kadar gözcü, yüksekliğiyle orantılı olasılıkla bir kaynak seçer ve onun için aday üretir.
//   Kaşif arı: deneme sayacı sınırı aşan kaynaklardan sayacı en büyük olan terk edilir, yerine rastgele bir kaynak gelir.
// Sıra: başlangıçta her kaynak için x, y. Aday üretiminde eksen, başka kaynak, φ. Gözcüde önce seçim sayısı, sonra
// aday. Kaşifte yeni kaynağın x, y'si.

export const ARI = { kaynak: 10, tur: 40 } as const;

export interface AriTuru {
  readonly kaynaklar: readonly Konum[];
  readonly deneme: readonly number[];
  readonly enIyi: Konum;
  readonly enIyiDeger: number;
  // Bu turda terk edilen kaynağın sırası, eski ve yeni yeri; kaşif çıkmadıysa null.
  readonly kasif: { readonly sira: number; readonly eski: Konum; readonly yeni: Konum } | null;
}

export interface AdayAyrintisi {
  readonly kaynak: number;
  readonly once: Konum;
  readonly aday: Konum;
  readonly kabul: boolean;
}

// Rulet seçimi: olasılıklar sırayla toplanır, s birikimi ilk kez geçmediği yerde durulur. Yuvarlama yüzünden
// toplam 1'e varmazsa son sıra seçilir.
export function rulet(olasiliklar: readonly number[], s: number): number {
  let birikim = 0;
  for (let i = 0; i < olasiliklar.length; i++) {
    birikim += olasiliklar[i] ?? 0;
    if (s < birikim) return i;
  }
  return Math.max(0, olasiliklar.length - 1);
}

export function ariKolonisi(ad: YuzeyAdi, limit: number, tohum: number) {
  const r = tohumluUretec(tohum);
  const f = (k: Konum) => yukseklik(ad, k.x, k.y);
  const kaynaklar: Konum[] = Array.from({ length: ARI.kaynak }, () => rastgeleKonum(r));
  const deneme: number[] = kaynaklar.map(() => 0);
  let enIyi = kaynaklar[enBuyukSira(kaynaklar.map(f))] ?? { x: 0, y: 0 };
  const baslangic: AriTuru = { kaynaklar: [...kaynaklar], deneme: [...deneme], enIyi, enIyiDeger: f(enIyi), kasif: null };

  // Komşu aday üretir ve açgözlü seçim yapar.
  const komsu = (i: number): AdayAyrintisi => {
    const x = kaynaklar[i] ?? { x: 0, y: 0 };
    const eksen = r.tamsayi(0, 1) === 0 ? 'x' : 'y';
    let k = r.tamsayi(0, ARI.kaynak - 2);
    if (k >= i) k++;
    const phi = r.aralik(-1, 1);
    const diger = kaynaklar[k] ?? x;
    const aday = { ...x, [eksen]: alanaSigdir(x[eksen] + phi * (x[eksen] - diger[eksen])) };
    const kabul = f(aday) > f(x);
    if (kabul) {
      kaynaklar[i] = aday;
      deneme[i] = 0;
    } else deneme[i] = (deneme[i] ?? 0) + 1;
    return { kaynak: i, once: x, aday, kabul };
  };

  const turlar: AriTuru[] = [];
  const isciler: AdayAyrintisi[] = [];
  let olasiliklar: number[] = [];
  // İlk turda işçi evresinden sonra kaynakların yeri: gözcüler bu yerlere göre seçer.
  let isciSonrasi: Konum[] = [];
  for (let t = 0; t < ARI.tur; t++) {
    for (let i = 0; i < ARI.kaynak; i++) {
      const a = komsu(i);
      if (t === 0) isciler.push(a);
    }
    if (t === 0) isciSonrasi = [...kaynaklar];
    const degerler = kaynaklar.map(f);
    const toplam = degerler.reduce((a, b) => a + b, 0);
    const p = degerler.map((d) => (toplam > 0 ? d / toplam : 1 / ARI.kaynak));
    if (t === 0) olasiliklar = p;
    for (let n = 0; n < ARI.kaynak; n++) komsu(rulet(p, r.sayi()));
    const aday = kaynaklar[enBuyukSira(kaynaklar.map(f))] ?? enIyi;
    if (f(aday) > f(enIyi)) enIyi = aday;
    let kasif: AriTuru['kasif'] = null;
    const terk = enBuyukSira(deneme);
    if ((deneme[terk] ?? 0) > limit) {
      const eski = kaynaklar[terk] ?? { x: 0, y: 0 };
      const yeni = rastgeleKonum(r);
      kaynaklar[terk] = yeni;
      deneme[terk] = 0;
      kasif = { sira: terk, eski, yeni };
    }
    turlar.push({ kaynaklar: [...kaynaklar], deneme: [...deneme], enIyi, enIyiDeger: f(enIyi), kasif });
  }
  return { baslangic, turlar, isciler, isciSonrasi, olasiliklar };
}

// ---------------------------------------------------------------------------------------------------------------
// Gri kurt. Sürünün en iyi üç kurdu alfa, beta ve deltadır; şimdiye kadar bulunan en iyi üç noktada dururlar. Her
// kurt, her liderden bir tahmin yapar ve yeni yeri üç tahminin ortalamasıdır:
//   A = 2 a r1 − a,  C = 2 r2,  D = |C L − X|,  X_L = L − A D
// a turdan tura a0'dan 0'a doğrusal iner. |A| 1'den büyükken tahmin liderin öbür yanına düşebilir: kurtlar dağılır
// ve arar. a küçülünce kurtlar liderlerin çevresinde toplanır.
// Sıra: başlangıçta her kurt için x, y. Her turda her kurt için önce x ekseninde alfa, beta, delta için r1, r2,
// sonra y ekseninde aynısı. Bütün kurtlar yer değiştirdikten sonra liderler sırayla güncellenir.

export const KURT = { kurt: 10, tur: 40 } as const;

export interface KurtTuru {
  readonly konumlar: readonly Konum[];
  // Alfa, beta, delta ve yükseklikleri.
  readonly liderler: readonly Konum[];
  readonly liderDegerleri: readonly number[];
  // Bu turda kullanılan a.
  readonly a: number;
}

export interface KusatmaAyrintisi {
  readonly kurt: number;
  readonly once: Konum;
  readonly tahminler: readonly Konum[];
  readonly sonra: Konum;
}

export function griKurt(ad: YuzeyAdi, a0: number, tohum: number) {
  const r = tohumluUretec(tohum);
  const f = (k: Konum) => yukseklik(ad, k.x, k.y);
  let konumlar: Konum[] = Array.from({ length: KURT.kurt }, () => rastgeleKonum(r));
  const liderler: Konum[] = [];
  const liderDegerleri: number[] = [];
  // Yeni bir nokta liderlerden birini geçerse araya girer, alttaki lider bir sıra iner.
  const guncelle = (k: Konum) => {
    const d = f(k);
    const sira = liderDegerleri.findIndex((l) => d > l);
    if (sira < 0) {
      if (liderler.length < 3) {
        liderler.push(k);
        liderDegerleri.push(d);
      }
      return;
    }
    liderler.splice(sira, 0, k);
    liderDegerleri.splice(sira, 0, d);
    liderler.length = Math.min(3, liderler.length);
    liderDegerleri.length = liderler.length;
  };
  konumlar.forEach(guncelle);
  const baslangic: KurtTuru = { konumlar, liderler: [...liderler], liderDegerleri: [...liderDegerleri], a: a0 };

  let ayrinti: KusatmaAyrintisi | null = null;
  let ilkHaritada = false;
  const turlar: KurtTuru[] = [];
  for (let t = 0; t < KURT.tur; t++) {
    const a = a0 * (1 - t / KURT.tur);
    const yeni = konumlar.map((k, i) => {
      const tahmin = (eksen: 'x' | 'y') =>
        liderler.map((l) => {
          const A = 2 * a * r.sayi() - a;
          const C = 2 * r.sayi();
          return l[eksen] - A * Math.abs(C * l[eksen] - k[eksen]);
        });
      const tx = tahmin('x');
      const ty = tahmin('y');
      const ort = (v: readonly number[]) => v.reduce((s, x) => s + x, 0) / v.length;
      const sonra = { x: alanaSigdir(ort(tx)), y: alanaSigdir(ort(ty)) };
      if (t === 0) {
        const tahminler = tx.map((x, j) => ({ x, y: ty[j] ?? 0 }));
        // Anlatılan kurt, üç tahmini de haritaya düşen ilk kurt: sahne harita dışındaki tahmini kenarda çizer ve
        // ortalama gözle izlenemez. Böyle kurt yoksa ilk kurt anlatılır.
        const haritada = tahminler.every((p) => Math.abs(p.x) <= ALAN.max && Math.abs(p.y) <= ALAN.max);
        if (ayrinti === null || (haritada && !ilkHaritada)) {
          ayrinti = { kurt: i, once: k, tahminler, sonra };
          ilkHaritada = haritada;
        }
      }
      return sonra;
    });
    konumlar = yeni;
    konumlar.forEach(guncelle);
    turlar.push({ konumlar, liderler: [...liderler], liderDegerleri: [...liderDegerleri], a });
  }
  return { baslangic, turlar, ayrinti: ayrinti as KusatmaAyrintisi | null };
}

// ---------------------------------------------------------------------------------------------------------------
// Sahne yardımcıları. Ajanlar ajan-0, ajan-1 ... adlarıyla; izler her ajanın tur tur geçtiği yollar.

export type AjanSusu = { readonly renk?: string; readonly vurgu?: number; readonly opacity?: number };

export function ajanlar(konumlar: readonly Konum[], sus: (i: number) => AjanSusu = () => ({})): StatePatch {
  return Object.fromEntries(konumlar.map((k, i) => [`ajan-${i}`, { x: k.x, y: k.y, renk: 'pirinc', vurgu: 0, opacity: 1, ...sus(i) }]));
}

// Tur tur yollar: yollar[t][i], t. turda i. ajanın yeri. Verilen tur aralığındaki her adım bir çizgi olur.
export function izler(yollar: readonly (readonly Konum[])[], ilk: number, son: number): StatePatch {
  const patch: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {};
  for (let t = ilk; t < son; t++) {
    (yollar[t] ?? []).forEach((a, i) => {
      const b = yollar[t + 1]?.[i];
      if (b) patch[`iz-${i}-${t}`] = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    });
  }
  return patch;
}

// Bir önceki adımın izlerini siler.
export const izYok = (onceki: StatePatch): StatePatch => Object.fromEntries(Object.keys(onceki).map((id) => [id, null]));

// Ajanların bir noktaya ortalama uzaklığı: sürünün ne kadar toplandığını gösterir.
export const dagilim = (konumlar: readonly Konum[], merkez: Konum): number =>
  konumlar.reduce((t, k) => t + Math.hypot(k.x - merkez.x, k.y - merkez.y), 0) / Math.max(1, konumlar.length);
