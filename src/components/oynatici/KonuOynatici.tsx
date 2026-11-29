import type { Timeline } from '@root101/cekirdek';
import { useStepPlayer } from '@root101/cekirdek/react';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import Sahne from '@/components/sahneler/Sahne.tsx';
import type { SahneVerisi } from '@/lib/sahne.ts';
import { doldur } from '@/lib/bicim.ts';
import { adimAnahtari, type Girdi, type KodSekmesi, type Konu } from '@/lib/konu.ts';
import type { KonuMetni } from '@/lib/metin-semasi.ts';
import { UI, type Dil } from '@/i18n/ui.ts';
import KodPaneli from './KodPaneli.tsx';
import Kontroller from './Kontroller.tsx';

// Konuların kodu ayrı parçalar halinde yüklenir; sayfa yalnızca kullanıcı girdiyi değiştirince kendi konusunu indirir.
const konuYukleyicileri = import.meta.glob<{ default: Konu }>('../../../icerik/*/*/konu.ts');

export interface OynaticiMetni {
  readonly adimlar: KonuMetni['adimlar'];
  readonly hesap: KonuMetni['hesap'];
  readonly girdiler: KonuMetni['girdiler'];
  readonly uyarilar: KonuMetni['uyarilar'];
  readonly etiketler: KonuMetni['etiketler'];
}

interface Props {
  readonly konuKlasoru: string;
  readonly dil: Dil;
  readonly sahneBasligi: string;
  readonly sahne: SahneVerisi;
  readonly timeline: Timeline;
  readonly uyari?: string | undefined;
  readonly girdiler: readonly Girdi[];
  readonly kod: { readonly sifirdan: KodSekmesi; readonly kutuphane: KodSekmesi };
  readonly metin: OynaticiMetni;
  readonly colab: string;
}

// Oynatıcı dar bir alana sığıyorsa, örneğin telefonda, sahne yaklaşır.
const DAR_GENISLIK = 640;

function useDar(ref: { current: HTMLElement | null }): boolean {
  const [dar, setDar] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const gozlemci = new ResizeObserver(([g]) => setDar((g?.contentRect.width ?? Infinity) < DAR_GENISLIK));
    gozlemci.observe(el);
    return () => gozlemci.disconnect();
  }, [ref]);
  return dar;
}

// Hesaplanan bir konunun oynatıcısı: sahne, adım açıklaması, kontroller, kod paneli, hesap kutusu ve kendin dene.
export default function KonuOynatici(props: Props) {
  const { konuKlasoru, dil, sahneBasligi, sahne, girdiler, kod, metin, colab } = props;
  const ui = UI[dil];
  const kimlik = useId();
  const kok = useRef<HTMLElement | null>(null);
  const dar = useDar(kok);
  const varsayilan = Object.fromEntries(girdiler.map((g) => [g.id, g.varsayilan]));
  const [girdi, setGirdi] = useState<Record<string, number>>(varsayilan);
  const [taslak, setTaslak] = useState<Record<string, string>>(
    Object.fromEntries(girdiler.map((g) => [g.id, String(g.varsayilan)])),
  );
  const [hata, setHata] = useState<string | null>(null);
  const [uretim, setUretim] = useState<{ timeline: Timeline; uyari?: string | undefined }>({
    timeline: props.timeline,
    uyari: props.uyari,
  });

  const { states, player, dispatch, frame, onKeyDown } = useStepPlayer(uretim.timeline);
  const adim = uretim.timeline.steps[player.step];
  const anahtar = adimAnahtari(adim?.id ?? '');
  // Sayılar adımın vardığı durumdan okunur; geçiş sırasında ara değerler gösterilmez.
  // deger kod panelinde görünen değişkenlerdir, hesap yalnızca metinlere ve hesap kutusuna girer.
  const yerler = (i: number) => ({ ...states[i]?.['deger'], ...states[i]?.['hesap'] });
  const degerler = states[player.step]?.['deger'] ?? {};
  const doldurulan = yerler(player.step);
  const yazi = metin.adimlar[anahtar];
  const baslik = yazi ? doldur(yazi.baslik, doldurulan, dil) : '';
  const aciklama = yazi ? doldur(yazi.metin, doldurulan, dil) : '';
  const basliklar = uretim.timeline.steps.map((s, i) => {
    const y = metin.adimlar[adimAnahtari(s.id)];
    return y ? doldur(y.baslik, yerler(i), dil) : s.id;
  });

  async function yenidenUret(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const yeni: Record<string, number> = {};
    for (const g of girdiler) {
      const v = Number((taslak[g.id] ?? '').replace(',', '.'));
      if (!Number.isFinite(v) || v < g.min || v > g.max) {
        setHata(doldur(ui.girdiHatasi, { etiket: metin.girdiler[g.id]?.etiket ?? g.id, min: g.min, max: g.max }, dil));
        return;
      }
      yeni[g.id] = v;
    }
    const yukle = konuYukleyicileri[`../../../icerik/${konuKlasoru}/konu.ts`];
    if (!yukle) return;
    const konu = (await yukle()).default;
    setHata(null);
    setGirdi(yeni);
    setUretim(konu.uret(yeni));
  }

  return (
    <section ref={kok} className="oynatici" tabIndex={0} onKeyDown={onKeyDown} aria-label={sahneBasligi}>
      {dar && (
        <p className="sahne-basligi-dar" aria-hidden="true">
          {baslik}
        </p>
      )}
      <div className="levha">
        <div className="ic">
          <Sahne sahne={sahne} frame={frame} baslik={baslik} etiketler={metin.etiketler} degerler={doldurulan} dil={dil} dar={dar} />
        </div>
      </div>

      <p className="aciklama" aria-live="polite">
        {aciklama}
      </p>

      <Kontroller player={player} dispatch={dispatch} basliklar={basliklar} ui={ui} />
      <p className="ipucu">{ui.klavye}</p>

      {uretim.uyari && metin.uyarilar[uretim.uyari] && (
        <p className="uyari" role="status">
          {metin.uyarilar[uretim.uyari]}
        </p>
      )}

      <KodPaneli kod={kod} girdi={girdi} anahtar={anahtar} degerler={degerler} colab={colab} ui={ui} dil={dil} />

      <div className="alt-paneller">
        <section className="panel hesap" aria-labelledby={`${kimlik}-hesap`}>
          <h2 id={`${kimlik}-hesap`}>{ui.hesap}</h2>
          {metin.hesap.map((satir, i) => (
            <p key={i} className="hesap-satiri">
              {doldur(satir, doldurulan, dil)}
            </p>
          ))}
        </section>

        <form className="panel kendin-dene" onSubmit={yenidenUret} aria-labelledby={`${kimlik}-dene`} noValidate>
          <h2 id={`${kimlik}-dene`}>{ui.kendinDene}</h2>
          {girdiler.map((g) => {
            const m = metin.girdiler[g.id];
            const deger = taslak[g.id] ?? '';
            const sayi = Number(deger.replace(',', '.'));
            return (
              <div key={g.id} className="girdi">
                <label htmlFor={`${kimlik}-${g.id}`}>{m?.etiket ?? g.id}</label>
                <div className="girdi-satiri">
                  <input
                    type="range"
                    min={g.min}
                    max={g.max}
                    step={g.adim}
                    value={Number.isFinite(sayi) ? Math.min(g.max, Math.max(g.min, sayi)) : g.varsayilan}
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(e) => {
                      setTaslak({ ...taslak, [g.id]: e.target.value });
                      setHata(null);
                    }}
                  />
                  <input
                    id={`${kimlik}-${g.id}`}
                    type="text"
                    inputMode="decimal"
                    value={deger}
                    aria-describedby={`${kimlik}-${g.id}-ipucu`}
                    aria-invalid={hata !== null}
                    onChange={(e) => {
                      setTaslak({ ...taslak, [g.id]: e.target.value });
                      setHata(null);
                    }}
                  />
                </div>
                <p id={`${kimlik}-${g.id}-ipucu`} className="ipucu">
                  {m?.ipucu}
                </p>
              </div>
            );
          })}
          {hata && (
            <p className="hata" role="alert">
              {hata}
            </p>
          )}
          <button type="submit">{ui.yeniden}</button>
        </form>
      </div>
    </section>
  );
}
