import { haritaOf, KALEMLER, labirentBoya, labirentGirdileri, labirentUyarla } from '@/lib/labirent-girdisi.ts';
import { labirentOzeti, labirentUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'sezgisel',
  sira: 6,
  sahne: { tur: 'labirent', sayi: 'h' },
  onKosul: ["arama/uniform-cost"],
  ilgili: ["arama/a-yildiz"],
  // Labirent sahnede kalemle çizilir; hazır harita seçilince hücreler o haritadan dolar.
  girdiler: labirentGirdileri(2),
  kalemler: KALEMLER,
  boya: labirentBoya,
  uyarla: labirentUyarla,
  uret: labirentUret('acgozlu', 'h', 2),
  defter: { hesapla: (g) => labirentOzeti('acgozlu', haritaOf(g, 2)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "import heapq",
        "",
        "def h(k, G):",
        "    return (abs(k[0] - G[0])",
        "            + abs(k[1] - G[1]))",
        "",
        "def acgozlu(harita, S, G):",
        "    kuyruk = [(h(S, G), S)]",
        "    gorulen = {S}",
        "    while kuyruk:",
        "        _, x = heapq.heappop(kuyruk)",
        "        if x == G:",
        "            return x",
        "        for k in komsular(harita, x):",
        "            if k not in gorulen:",
        "                gorulen.add(k)",
        "                f = h(k, G)",
        "                heapq.heappush(",
        "                    kuyruk, (f, k))",
      ],
      isaret: { baslangic: [3, 4, 5, 7, 8, 9], genislet: [10, 11, 14, 15, 16, 17, 18, 19], yol: [12, 13], ozet: [3, 4, 5] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "def h(a, b):",
        "    return (abs(a[0] - b[0])",
        "            + abs(a[1] - b[1]))",
        "",
        "yol = nx.astar_path(",
        "    G, (0, 0), (6, 11), heuristic=h,",
        "    weight=lambda u, v, d: 0)",
      ],
      isaret: { baslangic: [3, 4, 5], genislet: [7, 8, 9], yol: [7, 8, 9], ozet: [9] },
    },
  },
});
