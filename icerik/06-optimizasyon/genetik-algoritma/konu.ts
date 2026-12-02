import type { StatePatch, Step } from '@root101/cekirdek';
import { bireyUygunlugu, coz, enBuyuguSec, evrim, GA, tamSayisi } from '@/lib/genetik.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { genelTepedeMi, UYGUNLUK_ARAZISI, zirveyeYakinMi } from '@/lib/yerel-arama.ts';

// Sahnede durulan nesiller; ilk nesil ayrıntılı anlatılır.
export const NESILLER = [1, 2, 4, 8] as const;

// Nüfusun bireyleri arazide noktalar. renk: bireyin sırasına göre rota ya da göl; diğerleri pirinç.
function nufusIsaretleri(nufus: readonly string[], renk: (i: number) => string | undefined = () => undefined): StatePatch {
  return Object.fromEntries(nufus.map((k, i) => [`isaret-b${i}`, { w: coz(k), renk: renk(i) ?? 'pirinc' }]));
}

// Kromozomu kesim noktasından ikiye ayırarak yazar: 0110|1100.
const kesik = (k: string, kesim: number) => `${k.slice(0, kesim)}|${k.slice(kesim)}`;

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const oran = girdi['oran'] ?? 0.05;
  const tohum = Math.round(girdi['tohum'] ?? 5);
  const { nesiller, ilkCocuk: c } = evrim(oran, tohum);
  const nesil = (g: number) => nesiller[g] ?? [];
  const enIyi = (g: number) => {
    const n = nesil(g);
    const i = enBuyuguSec(n.map(bireyUygunlugu));
    const k = n[i] ?? '';
    return { i, k, tam: tamSayisi(k), x: coz(k), f: bireyUygunlugu(k) };
  };
  const ozet = (g: number) => {
    const e = enIyi(g);
    return { nesil: g, enIyiK: e.k, enIyiTam: e.tam, enIyiX: e.x, enIyiF: e.f };
  };
  const nokta = (g: number): StatePatch => ({ [`nokta-${g}`]: { i: g, kayip: enIyi(g).f } });
  const ilk = nesil(0);
  const ilkUygun = ilk.map(bireyUygunlugu);
  const anne = ilk[c.anne.kazanan] ?? '';
  const baba = ilk[c.baba.kazanan] ?? '';
  const secim = {
    a1: ilkUygun[c.anne.adaylar[0] ?? 0] ?? 0,
    a2: ilkUygun[c.anne.adaylar[1] ?? 0] ?? 0,
    b1: ilkUygun[c.baba.adaylar[0] ?? 0] ?? 0,
    b2: ilkUygun[c.baba.adaylar[1] ?? 0] ?? 0,
    anneF: bireyUygunlugu(anne),
    babaF: bireyUygunlugu(baba),
  };
  const cocuk = {
    anneK: kesik(anne, c.kesim),
    babaK: kesik(baba, c.kesim),
    kesim: c.kesim,
    cocukK: kesik(c.caprazlanmis, c.kesim),
    cocukX: coz(c.caprazlanmis),
    cocukF: bireyUygunlugu(c.caprazlanmis),
    sonraK: c.mutasyonlu,
    sonraX: coz(c.mutasyonlu),
    sonraF: bireyUygunlugu(c.mutasyonlu),
    degisen: c.degisen.length,
  };
  const yarisanlar = new Set([...c.anne.adaylar, ...c.baba.adaylar]);
  const kazananlar = new Set([c.anne.kazanan, c.baba.kazanan]);

  const steps: Step[] = [
    { id: 'baslangic', duration: 600 },
    { id: 'kromozom', patch: nufusIsaretleri(ilk, (i) => (i === enIyi(0).i ? 'rota' : undefined)) },
    {
      id: 'secim',
      patch: { ...nufusIsaretleri(ilk, (i) => (kazananlar.has(i) ? 'rota' : yarisanlar.has(i) ? 'gol' : undefined)), deger: { ...ozet(0), ...secim }, hesap: { ...ozet(0), ...cocuk } },
    },
    {
      id: 'caprazlama',
      duration: 900,
      patch: {
        ...nufusIsaretleri(ilk, (i) => (kazananlar.has(i) ? 'rota' : undefined)),
        'isaret-cocuk': { w: cocuk.cocukX, renk: 'gol' },
        deger: { ...ozet(0), ...cocuk },
      },
    },
    { id: c.degisen.length ? 'mutasyon' : 'degismedi', duration: 900, patch: { 'isaret-cocuk': { w: cocuk.sonraX, renk: 'gol' }, deger: { ...ozet(0), ...cocuk } } },
  ];
  for (const g of NESILLER) {
    const yeni = nesil(g);
    const e = enIyi(g);
    steps.push({
      id: `nesil@${g}`,
      duration: 1000,
      patch: { 'isaret-cocuk': null, ...nufusIsaretleri(yeni, (i) => (i === e.i ? 'rota' : undefined)), top: { w: e.x }, ...nokta(g), deger: ozet(g), hesap: { ...ozet(g), ...cocuk } },
    });
  }
  // Son neslin en iyisi: zirvenin yakınında, genel tepenin yamacında ya da yerel bir tepede.
  const sonX = enIyi(GA.nesil).x;
  steps.push({ id: zirveyeYakinMi(sonX) ? 'zirve' : genelTepedeMi(sonX) ? 'yamac' : 'takildi', duration: 600 });

  const uyari = oran === 0 ? 'mutasyonsuz' : oran >= 0.15 ? 'yuksek' : undefined;
  return {
    timeline: {
      initial: {
        ...nufusIsaretleri(ilk),
        grafik: { n: GA.nesil, ust: 1.1 },
        ...nokta(0),
        deger: { ...ozet(0), oran, nufus: GA.nufus },
        hesap: { ...ozet(0), ...cocuk },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'genetik-algoritma',
  sira: 4,
  sahne: { tur: 'arazi', arazi: UYGUNLUK_ARAZISI },
  onKosul: ['optimizasyon/tavlama'],
  ilgili: ['optimizasyon/secim', 'optimizasyon/ga-ile-ag', 'optimizasyon/parcacik-surusu'],
  girdiler: [
    { id: 'oran', min: 0, max: 0.2, adim: 0.01, varsayilan: 0.05 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 5 },
  ],
  uret,
  defter: { hesapla: (g) => evrim(g['oran'] ?? 0.05, Math.round(g['tohum'] ?? 5)).nesiller.flat().map(tamSayisi) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import random',
        '# f: optimizasyon arazisi konusundaki',
        '',
        'random.seed({tohum:t})',
        'def uygun(k):',
        '    return f(int(k, 2) / 255 * 10)',
        'def turnuva(nufus):',
        '    a, b = random.choices(nufus, k=2)',
        '    return max(a, b, key=uygun)',
        'def mutasyon(k, oran):',
        "    return ''.join(",
        "        '10'[int(b)] if",
        '        random.random() < oran',
        '        else b for b in k)',
        '',
        "nufus = [''.join(random.choice('01')",
        '         for _ in range(8))',
        '         for _ in range(8)]',
        'for nesil in range(8):',
        '    yeni = [max(nufus, key=uygun)]',
        '    while len(yeni) < 8:',
        '        a = turnuva(nufus)',
        '        b = turnuva(nufus)',
        '        kes = random.randint(1, 7)',
        '        c = a[:kes] + b[kes:]',
        '        yeni.append(',
        '            mutasyon(c, {oran}))',
        '    nufus = yeni',
        'en_iyi = max(nufus, key=uygun)',
        'print(en_iyi, uygun(en_iyi))',
      ],
      isaret: {
        baslangic: [16, 17, 18],
        kromozom: [5, 6],
        secim: [7, 8, 9, 22, 23],
        caprazlama: [24, 25],
        mutasyon: [10, 11, 12, 13, 14, 26, 27],
        degismedi: [10, 11, 12, 13, 14, 26, 27],
        nesil: [19, 20, 21, 28],
        zirve: [29, 30],
        yamac: [29, 30],
        takildi: [29, 30],
      },
    },
    kutuphane: {
      kutuphane: 'PyGAD',
      satirlar: [
        'import pygad',
        '# f: optimizasyon arazisi konusundaki',
        '',
        'def uygun(ga, k, i):',
        "    tam = int(''.join(map(str, k)), 2)",
        '    return f(tam / 255 * 10)',
        '',
        'ga = pygad.GA(',
        '  num_generations=8,',
        '  num_parents_mating=8,',
        '  sol_per_pop=8, num_genes=8,',
        '  gene_space=[0, 1],',
        '  gene_type=int,',
        '  fitness_func=uygun,',
        "  parent_selection_type='tournament',",
        '  K_tournament=2,',
        '  keep_elitism=1,',
        "  crossover_type='single_point',",
        '  # Mutasyon değeri [0, 1] içinden',
        '  # rastgele seçer, yarısı aynı kalır.',
        '  mutation_probability={oran},',
        '  random_seed={tohum:t})',
        'ga.run()',
        'print(ga.best_solution())',
      ],
      isaret: {
        baslangic: [8, 11, 12, 13],
        kromozom: [4, 5, 6],
        secim: [10, 15, 16],
        caprazlama: [18],
        mutasyon: [19, 20, 21],
        degismedi: [19, 20, 21],
        nesil: [9, 17, 23],
        zirve: [24],
        yamac: [24],
        takildi: [24],
      },
    },
  },
});
