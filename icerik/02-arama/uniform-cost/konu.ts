import { labirentOzeti, labirentUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'uniform-cost',
  sira: 5,
  sahne: { tur: 'labirent', sayi: 'g' },
  onKosul: ["arama/bfs"],
  ilgili: ["arama/a-yildiz", "arama/sezgisel"],
  girdiler: [{ id: 'harita', min: 1, max: 3, adim: 1, varsayilan: 2 }],
  uret: labirentUret('ucs', 'g', 2),
  defter: { hesapla: (g) => labirentOzeti('ucs', Math.round(g['harita'] ?? 2)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "import heapq",
        "",
        "def ucs(harita, S, G):",
        "    kuyruk = [(0, S)]",
        "    g = {S: 0}",
        "    while kuyruk:",
        "        gx, x = heapq.heappop(kuyruk)",
        "        if x == G:",
        "            return gx",
        "        for k in komsular(harita, x):",
        "            yg = gx + maliyet(k)",
        "            if yg < g.get(k, 1e9):",
        "                g[k] = yg",
        "                heapq.heappush(",
        "                    kuyruk, (yg, k))",
      ],
      isaret: { baslangic: [3, 4, 5], genislet: [6, 7, 10, 11, 12, 13, 14, 15], yol: [8, 9], ozet: [9] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "yol = nx.dijkstra_path(",
        "    G, (0, 0), (6, 11),",
        "    weight=maliyet)",
        "print(yol)",
      ],
      isaret: { baslangic: [3], genislet: [3, 4, 5], yol: [6], ozet: [6] },
    },
  },
});
