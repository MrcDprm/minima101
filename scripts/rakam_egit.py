"""Rakam tanıyan ağın eğitimi. Sitedeki ağırlıkları ve örnek çizimleri bu betik üretir.

Hazır bir veri kümesi indirilmez: her rakam birkaç kalem çizgisinden oluşan bir şablondur. Şablon rastgele
döndürülür, eğilir, büyütülüp küçültülür, ızgaranın bir yerine çizilir ve kalınlığı değişir; sonra sitedeki
kendin çiz konusunun yaptığı gibi ortalanır. Ağ 144 girdi, 32 ReLU gizli nöron ve 10 softmax çıktıdan oluşur,
numpy ile Adam kullanılarak eğitilir. Tohumlar sabit olduğu için betik her çalıştığında aynı ağırlıkları verir.

Kullanım: python scripts/rakam_egit.py
Çıktılar: src/lib/rakam-agirlik.json, src/lib/rakam-ornekleri.json
"""

import json
import math
from pathlib import Path

import numpy as np

N = 12  # ızgara kenarı
KUTU = 10  # ortalanınca rakamın sığdığı kare
GIZLI = 32
KOK = Path(__file__).resolve().parent.parent


def yay(cx, cy, rx, ry, a0, a1, n=14):
    """Elips yayı; açı derece, 0 sağ, 90 aşağı."""
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


# Her rakamın bir ya da birkaç yazılışı; her yazılış birkaç çizgiden oluşur. Koordinatlar birim karede, y aşağı.
SABLONLAR = {
    0: [[yay(0.5, 0.5, 0.28, 0.4, 0, 360, 24)], [yay(0.5, 0.5, 0.33, 0.4, -90, 270, 24)]],
    1: [[[(0.5, 0.1), (0.5, 0.9)]], [[(0.32, 0.28), (0.52, 0.1), (0.52, 0.9)]], [[(0.32, 0.28), (0.52, 0.1), (0.52, 0.9)], [(0.32, 0.9), (0.72, 0.9)]]],
    2: [[yay(0.5, 0.32, 0.27, 0.22, 190, 380) + [(0.22, 0.9), (0.8, 0.9)]], [yay(0.48, 0.33, 0.28, 0.23, 200, 400) + [(0.2, 0.88), (0.5, 0.82), (0.82, 0.9)]]],
    3: [[yay(0.48, 0.3, 0.26, 0.2, 200, 450), yay(0.48, 0.7, 0.28, 0.2, 270, 520)], [[(0.22, 0.1), (0.75, 0.1), (0.45, 0.45)] + yay(0.47, 0.68, 0.29, 0.22, 270, 520)]],
    4: [
        [[(0.62, 0.9), (0.62, 0.1), (0.2, 0.66), (0.82, 0.66)]],
        [[(0.28, 0.1), (0.24, 0.6), (0.8, 0.6)], [(0.64, 0.3), (0.64, 0.9)]],
        [[(0.26, 0.1), (0.26, 0.6), (0.8, 0.6)], [(0.7, 0.1), (0.7, 0.9)]],
    ],
    5: [[[(0.74, 0.1), (0.3, 0.1), (0.27, 0.46)] + yay(0.48, 0.66, 0.28, 0.24, 235, 500)]],
    6: [[yay(0.66, 0.5, 0.36, 0.42, 255, 180, 10) + yay(0.5, 0.68, 0.22, 0.22, 180, 540, 20)], [[(0.68, 0.1), (0.32, 0.55)] + yay(0.5, 0.68, 0.21, 0.21, 200, 560, 20)]],
    7: [[[(0.2, 0.1), (0.8, 0.1), (0.42, 0.9)]], [[(0.2, 0.1), (0.8, 0.1), (0.42, 0.9)], [(0.36, 0.5), (0.72, 0.5)]], [[(0.24, 0.22), (0.24, 0.1), (0.8, 0.1), (0.5, 0.9)]]],
    8: [[yay(0.5, 0.29, 0.22, 0.19, 0, 360, 20), yay(0.5, 0.7, 0.26, 0.2, 0, 360, 20)], [yay(0.5, 0.29, 0.2, 0.19, 90, 450, 20) + yay(0.5, 0.7, 0.26, 0.2, 270, 630, 20)]],
    9: [
        [yay(0.5, 0.32, 0.25, 0.22, 0, 360, 20), [(0.75, 0.32), (0.7, 0.9)]],
        [yay(0.48, 0.32, 0.25, 0.22, 10, 370, 20) + [(0.72, 0.6), (0.6, 0.9)]],
        [yay(0.48, 0.3, 0.24, 0.2, 0, 360, 20), [(0.72, 0.3), (0.72, 0.72)] + yay(0.5, 0.72, 0.22, 0.16, 0, 140, 8)],
    ],
}


def ciz(cizgiler, rng, egik=True):
    """Bir yazılışı ızgaraya rastgele dönüşümle çizer; 0 ve 1'lerden oluşan N × N dizi döndürür."""
    aci = math.radians(rng.uniform(-14, 14)) if egik else 0
    kayma = rng.uniform(-0.25, 0.25) if egik else 0
    sx = rng.uniform(0.7, 1.1) if egik else 1
    boy = rng.uniform(7, 11.5) if egik else 10
    kalin = rng.uniform(0.45, 0.95) if egik else 0.6
    ox = rng.uniform(0, N - boy * 0.85)
    oy = rng.uniform(0, N - boy)
    noktalar = []
    for cizgi in cizgiler:
        p = []
        for x, y in cizgi:
            x, y = x - 0.5 + (rng.uniform(-0.03, 0.03) if egik else 0), y - 0.5 + (rng.uniform(-0.03, 0.03) if egik else 0)
            x = x * sx + kayma * y
            x, y = x * math.cos(aci) - y * math.sin(aci), x * math.sin(aci) + y * math.cos(aci)
            p.append((ox + (x + 0.5) * boy * 0.85, oy + (y + 0.5) * boy))
        noktalar.append(p)
    izgara = np.zeros((N, N), dtype=np.int8)
    for r in range(N):
        for c in range(N):
            px, py = c + 0.5, r + 0.5
            for p in noktalar:
                for (x0, y0), (x1, y1) in zip(p, p[1:]):
                    dx, dy = x1 - x0, y1 - y0
                    t = 0 if dx == dy == 0 else max(0, min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)))
                    if math.hypot(px - x0 - t * dx, py - y0 - t * dy) < kalin:
                        izgara[r, c] = 1
                        break
                if izgara[r, c]:
                    break
    return izgara


def ortala(izgara):
    """Sitedeki ortalama: dolu hücrelerin kutusu bulunur, uzun kenarı KUTU olacak biçimde büyütülür ya da
    küçültülür ve ortaya konur. Küçültmede hedef hücre, karşılık gelen kaynak hücrelerden biri doluysa dolar.
    Bütün hesap tam sayıyla yapılır; TypeScript sürümü aynı sonucu verir."""
    satirlar = [r for r in range(N) if izgara[r].any()]
    sutunlar = [c for c in range(N) if izgara[:, c].any()]
    yeni = np.zeros((N, N), dtype=np.int8)
    if not satirlar:
        return yeni
    r0, r1, c0, c1 = satirlar[0], satirlar[-1], sutunlar[0], sutunlar[-1]
    h, w = r1 - r0 + 1, c1 - c0 + 1
    m = max(h, w)
    nh, nw = max(1, (2 * h * KUTU + m) // (2 * m)), max(1, (2 * w * KUTU + m) // (2 * m))
    orr, oc = (N - nh) // 2, (N - nw) // 2
    for i in range(nh):
        rs, re = r0 + (i * m) // KUTU, min(r1, r0 + ((i + 1) * m + KUTU - 1) // KUTU - 1)
        for j in range(nw):
            cs, ce = c0 + (j * m) // KUTU, min(c1, c0 + ((j + 1) * m + KUTU - 1) // KUTU - 1)
            yeni[orr + i, oc + j] = 1 if izgara[rs : max(rs, re) + 1, cs : max(cs, ce) + 1].any() else 0
    return yeni


def veri(adet, tohum):
    rng = np.random.RandomState(tohum)
    X, Y = np.zeros((adet, N * N), dtype=np.float64), np.zeros(adet, dtype=np.int64)
    for k in range(adet):
        rakam = k % 10
        yazilis = SABLONLAR[rakam][rng.randint(len(SABLONLAR[rakam]))]
        X[k] = ortala(ciz(yazilis, rng)).reshape(-1)
        Y[k] = rakam
    return X, Y


def egit(X, Y, tohum=7, epok=40, yigin=64, lr=0.01):
    rng = np.random.RandomState(tohum)
    W1 = rng.randn(GIZLI, N * N) * math.sqrt(2 / (N * N))
    b1 = np.zeros(GIZLI)
    W2 = rng.randn(10, GIZLI) * math.sqrt(2 / GIZLI)
    b2 = np.zeros(10)
    params = [W1, b1, W2, b2]
    m = [np.zeros_like(p) for p in params]
    v = [np.zeros_like(p) for p in params]
    t = 0
    for e in range(epok):
        sira = rng.permutation(len(X))
        for k in range(0, len(X), yigin):
            idx = sira[k : k + yigin]
            x, y = X[idx], Y[idx]
            z1 = x @ W1.T + b1
            h = np.maximum(0, z1)
            z2 = h @ W2.T + b2
            p = np.exp(z2 - z2.max(axis=1, keepdims=True))
            p /= p.sum(axis=1, keepdims=True)
            d2 = p
            d2[np.arange(len(y)), y] -= 1
            d2 /= len(y)
            gW2, gb2 = d2.T @ h, d2.sum(0)
            d1 = (d2 @ W2) * (z1 > 0)
            gW1, gb1 = d1.T @ x, d1.sum(0)
            t += 1
            for i, g in enumerate([gW1, gb1, gW2, gb2]):
                m[i] = 0.9 * m[i] + 0.1 * g
                v[i] = 0.999 * v[i] + 0.001 * g * g
                params[i] -= lr * (m[i] / (1 - 0.9**t)) / (np.sqrt(v[i] / (1 - 0.999**t)) + 1e-8)
        if e == epok // 2:
            lr /= 3
    return params


def dogruluk(params, X, Y):
    W1, b1, W2, b2 = params
    return float(((np.maximum(0, X @ W1.T + b1) @ W2.T + b2).argmax(1) == Y).mean())


if __name__ == "__main__":
    X, Y = veri(30000, 1)
    Xt, Yt = veri(3000, 2)
    params = egit(X, Y)
    # Site üç basamağa yuvarlanmış ağırlıkları kullanır; doğruluk da onlarla ölçülür.
    yuvarlak = [np.round(p, 3) for p in params]
    print("eğitim doğruluğu", dogruluk(yuvarlak, X, Y), "deneme doğruluğu", dogruluk(yuvarlak, Xt, Yt))
    W1, b1, W2, b2 = yuvarlak
    agirlik = {"gizli": GIZLI, "w1": W1.reshape(-1).tolist(), "b1": b1.tolist(), "w2": W2.reshape(-1).tolist(), "b2": b2.tolist()}
    (KOK / "src/lib/rakam-agirlik.json").write_text(json.dumps(agirlik, separators=(",", ":")) + "\n", encoding="utf-8")
    # Örnek çizimler: her rakamın ilk yazılışı, eğilmeden çizilip ortalanmış.
    rng = np.random.RandomState(3)
    ornekler = {str(r): ["".join(str(v) for v in satir) for satir in ortala(ciz(SABLONLAR[r][0], rng, egik=False))] for r in range(10)}
    (KOK / "src/lib/rakam-ornekleri.json").write_text(json.dumps(ornekler, indent=1) + "\n", encoding="utf-8")
