import { haritaOf, KALEMLER, labirentBoya, labirentGirdileri, labirentUyarla } from '@/lib/labirent-girdisi.ts';
import { labirentOzeti, labirentUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'bfs',
  sira: 3,
  sahne: { tur: 'labirent', sayi: 'adim' },
  onKosul: ["arama/arama-problemi"],
  ilgili: ["arama/dfs", "arama/uniform-cost"],
  // Labirent sahnede kalemle çizilir; hazır harita seçilince hücreler o haritadan dolar.
  girdiler: labirentGirdileri(1),
  kalemler: KALEMLER,
  boya: labirentBoya,
  uyarla: labirentUyarla,
  uret: labirentUret('bfs', 'g', 1),
  defter: { hesapla: (g) => labirentOzeti('bfs', haritaOf(g, 1)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "from collections import deque",
        "",
        "def bfs(harita, S, G):",
        "    kuyruk = deque([S])",
        "    ebeveyn = {S: None}",
        "    while kuyruk:",
        "        x = kuyruk.popleft()",
        "        if x == G:",
        "            break",
        "        for k in komsular(harita, x):",
        "            if k not in ebeveyn:",
        "                ebeveyn[k] = x",
        "                kuyruk.append(k)",
        "    return ebeveyn",
      ],
      isaret: { baslangic: [3, 4, 5], genislet: [6, 7, 10, 11, 12, 13], yol: [8, 9, 14], ozet: [14] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "G = nx.grid_2d_graph(7, 12)",
        "G.remove_nodes_from(duvarlar)",
        "yol = nx.shortest_path(",
        "    G, (0, 0), (6, 11))",
        "print(len(yol) - 1)",
      ],
      isaret: { baslangic: [3, 4], genislet: [5, 6], yol: [5, 6, 7], ozet: [7] },
    },
  },
});
