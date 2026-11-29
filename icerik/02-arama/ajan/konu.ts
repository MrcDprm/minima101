import { ajanOzeti, ajanUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'ajan',
  sira: 1,
  sahne: { tur: 'labirent', sayi: null },
  onKosul: [],
  ilgili: ["arama/arama-problemi", "arama/bfs"],
  girdiler: [{ id: 'harita', min: 1, max: 3, adim: 1, varsayilan: 1 }],
  uret: ajanUret,
  defter: { hesapla: (g) => ajanOzeti(Math.round(g['harita'] ?? 1)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "def ajan(algi):",
        "    sag_acik, on_acik = algi",
        "    if sag_acik:",
        "        return \"saga don, ilerle\"",
        "    if on_acik:",
        "        return \"ilerle\"",
        "    return \"sola don\"",
        "",
        "ortam.baslat()",
        "while not ortam.hedefte():",
        "    algi = ortam.algila()",
        "    eylem = ajan(algi)",
        "    ortam.uygula(eylem)",
      ],
      isaret: { ortam: [9], algi: [2, 11], kural: [1, 2, 3, 4, 5, 6, 7, 12], dongu: [10, 11, 12, 13], hedef: [10], takildi: [10], ozet: [1] },
    },
    kutuphane: {
      kutuphane: 'Gymnasium',
      satirlar: [
        "import gymnasium as gym",
        "",
        "env = gym.make(\"FrozenLake-v1\")",
        "algi, _ = env.reset(seed=0)",
        "bitti = False",
        "while not bitti:",
        "    eylem = env.action_space.sample()",
        "    algi, odul, son, kes, _ = (",
        "        env.step(eylem))",
        "    bitti = son or kes",
        "print(odul)",
      ],
      isaret: { ortam: [3, 4], algi: [8, 9], kural: [7], dongu: [6, 7, 8, 9, 10], hedef: [10, 11], takildi: [10], ozet: [11] },
    },
  },
});
