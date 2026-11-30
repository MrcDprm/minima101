import { haritaOf, KALEMLER, labirentBoya, labirentGirdileri, labirentUyarla } from '@/lib/labirent-girdisi.ts';
import { labirentOzeti, labirentUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'a-yildiz',
  sira: 7,
  sahne: { tur: 'labirent', sayi: 'f' },
  onKosul: ["arama/uniform-cost", "arama/sezgisel"],
  ilgili: ["arama/bfs", "ornekten-ogrenmek/gradyan-inisi"],
  // Labirent sahnede kalemle çizilir; hazır harita seçilince hücreler o haritadan dolar.
  girdiler: labirentGirdileri(2),
  kalemler: KALEMLER,
  boya: labirentBoya,
  uyarla: labirentUyarla,
  uret: labirentUret('astar', 'f', 2),
  defter: { hesapla: (g) => labirentOzeti('astar', haritaOf(g, 2)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "import heapq",
        "",
        "def astar(harita, S, G):",
        "    kuyruk = [(h(S, G), 0, S)]",
        "    g = {S: 0}",
        "    while kuyruk:",
        "        _, gx, x = heapq.heappop(",
        "            kuyruk)",
        "        if x == G:",
        "            return gx",
        "        for k in komsular(harita, x):",
        "            yg = gx + maliyet(k)",
        "            if yg < g.get(k, 1e9):",
        "                g[k] = yg",
        "                f = yg + h(k, G)",
        "                heapq.heappush(",
        "                    kuyruk,",
        "                    (f, yg, k))",
      ],
      isaret: { baslangic: [3, 4, 5], genislet: [6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18], yol: [9, 10], ozet: [15] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "yol = nx.astar_path(",
        "    G, (0, 0), (6, 11),",
        "    heuristic=h, weight=maliyet)",
        "print(yol)",
      ],
      isaret: { baslangic: [3], genislet: [3, 4, 5], yol: [6], ozet: [6] },
    },
  },
});
