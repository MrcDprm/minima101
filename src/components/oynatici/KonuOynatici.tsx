import type { Timeline } from '@root101/cekirdek';
import { useStepPlayer } from '@root101/cekirdek/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react';
import CozumluSoru from '@/components/konu/CozumluSoru.tsx';
import KendiniSina, { type Soru } from '@/components/konu/KendiniSina.tsx';
import Sahne, { secilebilirMi, secimBilgisi } from '@/components/sahneler/Sahne.tsx';
import type { SahneVerisi } from '@/lib/sahne.ts';
import { doldur } from '@/lib/bicim.ts';
import { adimAnahtari, type Girdi, type KodSekmesi, type Konu } from '@/lib/konu.ts';
import type { KonuMetni } from '@/lib/metin-semasi.ts';
import { UI, type Dil } from '@/i18n/ui.ts';
import KodPaneli from './KodPaneli.tsx';
import AdimCizgisi from './AdimCizgisi.tsx';

// Konuların kodu ayrı parçalar halinde yüklenir; sayfa yalnızca kullanıcı girdiyi değiştirince kendi konusunu indirir.
const konuYukleyicileri = import.meta.glob<{ default: Konu }>('../../../icerik/*/*/konu.ts');

export interface OynaticiMetni {
  readonly adimlar: KonuMetni['adimlar'];
  readonly hesap: KonuMetni['hesap'];
  readonly girdiler: KonuMetni['girdiler'];
  readonly uyarilar: KonuMetni['uyarilar'];
  readonly etiketler: KonuMetni['etiketler'];
}

export interface Baglanti {
  readonly ad: string;
  readonly adres: string;
  readonly var: boolean;
}

// Levha sayfasının üstündeki künye: levha numarası, başlık, terim ve kısa bilgiler. Ünite ve konu sırası
// ekranda üst şeritteki konumda yazar, burada ekran okuyucu için durur.
export interface KonuUstu {
  readonly levha: number;
  readonly sira: string;
  readonly baslik: string;
  readonly terim?: string | undefined;
  readonly tanim: string;
  readonly kunye: readonly string[];
}

interface Props {
  readonly ust: KonuUstu;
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
  readonly cozumluSoru: KonuMetni['cozumluSoru'];
  readonly sorular: readonly Soru[];
  readonly kaynaklar: KonuMetni['kaynaklar'];
  readonly ilgili: readonly Baglanti[];
  readonly onKosul: readonly Baglanti[];
  readonly onceki: Baglanti | null;
  readonly sonraki: Baglanti | null;
}

type Sekme = 'kod' | 'hesap' | 'dene' | 'cozum' | 'sina' | 'kaynak';
const SEKMELER: readonly Sekme[] = ['kod', 'hesap', 'dene', 'cozum', 'sina', 'kaynak'];

// Sahne dar bir alana sığıyorsa, örneğin telefonda, kamera yaklaşır ve yazılar büyür.
const DAR_GENISLIK = 560;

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

// Bir konunun çalışma masası, açık bir atlas gibi: solda levha sayfası, yani künye, levha ve adım rotası; sağda
// metin sayfası, yani adım metni ve sekmeler. Sayfa hiçbir ekranda kaymaz. Telefonda levha üstte, adım metni
// altında durur; sekmeler alttan açılan bir paneldir.
export default function KonuOynatici(props: Props) {
  const { ust, konuKlasoru, dil, sahneBasligi, sahne, girdiler, kod, metin, colab } = props;
  const ui = UI[dil];
  const kimlik = useId();
  const sahneKutusu = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const dar = useDar(sahneKutusu);
  const [sekme, setSekme] = useState<Sekme>('kod');
  // Telefonda sekme paneli kapalı başlar, bir sekmeye dokununca alttan açılır. Geniş ekranda bu durum kullanılmaz.
  const [panelAcik, setPanelAcik] = useState(false);
  const [secim, setSecim] = useState<string | null>(null);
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
  const adimlar = uretim.timeline.steps;
  const son = adimlar.length - 1;
  const adim = adimlar[player.step];
  const anahtar = adimAnahtari(adim?.id ?? '');
  // Sayılar adımın vardığı durumdan okunur; geçiş sırasında ara değerler gösterilmez.
  // deger kod panelinde görünen değişkenlerdir, hesap yalnızca metinlere ve hesap kutusuna girer.
  const yerler = (i: number) => ({ ...states[i]?.['deger'], ...states[i]?.['hesap'] });
  const degerler = states[player.step]?.['deger'] ?? {};
  const doldurulan = yerler(player.step);
  const yazi = metin.adimlar[anahtar];
  const baslik = yazi ? doldur(yazi.baslik, doldurulan, dil) : '';
  const aciklama = yazi ? doldur(yazi.metin, doldurulan, dil) : '';
  const basliklar = adimlar.map((s, i) => {
    const y = metin.adimlar[adimAnahtari(s.id)];
    return y ? doldur(y.baslik, yerler(i), dil) : s.id;
  });
  const kisalar = adimlar.map((s, i) => {
    const y = metin.adimlar[adimAnahtari(s.id)];
    return y ? doldur(y.kisa, yerler(i), dil) : String(i + 1);
  });
  const secilebilir = secilebilirMi(sahne);
  const secimBilgi = secimBilgisi(sahne, frame, secim, ui, dil);

  // Ok tuşları ve boşluk adım değiştirir; sekme kartındaki kutular, sekmeler ve düğmeler kendi işini yapar.
  function tusaBas(e: KeyboardEvent<HTMLElement>) {
    const hedef = e.target as HTMLElement;
    if (hedef !== e.currentTarget && hedef.closest('.sekme-karti, input, textarea, select, a')) return;
    onKeyDown(e);
  }

  function paneliKapat() {
    setPanelAcik(false);
    document.getElementById(`${kimlik}-sekme-${sekme}`)?.focus();
  }

  useEffect(() => {
    if (panelAcik) panel.current?.focus({ preventScroll: true });
  }, [panelAcik]);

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
    setSecim(null);
    setUretim(konu.uret(yeni));
  }

  const sekmeAdi: Record<Sekme, string> = {
    kod: ui.kod,
    hesap: ui.hesap,
    dene: ui.kendinDene,
    cozum: ui.cozumluSoru,
    sina: ui.kendiniSina,
    kaynak: ui.kaynaklar,
  };

  function sekmeTusu(e: KeyboardEvent<HTMLButtonElement>, s: Sekme) {
    const i = SEKMELER.indexOf(s);
    const yon = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!yon) return;
    e.preventDefault();
    const yeni = SEKMELER[(i + yon + SEKMELER.length) % SEKMELER.length] ?? 'kod';
    setSekme(yeni);
    setPanelAcik(true);
    document.getElementById(`${kimlik}-sekme-${yeni}`)?.focus();
  }

  const sonrakiKonu = props.sonraki;
  return (
    <section className="masa" tabIndex={0} onKeyDown={tusaBas} aria-label={sahneBasligi} aria-keyshortcuts="ArrowLeft ArrowRight Space">
      <div className="orta">
        <header className="konu-ust">
          <p className="levha-no">
            <span>{ui.levhaKisa}</span>
            <b>{ust.levha}</b>
          </p>
          <div className="konu-adi">
            <p className="gizli">{ust.sira}</p>
            <h1>{ust.baslik}</h1>
            {ust.terim && (
              <p className="terim" lang="en">
                {ust.terim}
              </p>
            )}
          </div>
          <p className="kunye">
            {ust.kunye.map((k, i) => (
              <span key={k}>
                {k}
                {i < ust.kunye.length - 1 ? ', ' : ''}
              </span>
            ))}
          </p>
        </header>

        <div className="masa-sahne" ref={sahneKutusu}>
          <div className="levha">
            <div className="ic">
              <Sahne
                sahne={sahne}
                frame={frame}
                baslik={baslik}
                etiketler={metin.etiketler}
                degerler={doldurulan}
                dil={dil}
                dar={dar}
                secim={secim}
                onSec={secilebilir ? setSecim : undefined}
              />
            </div>
            {/* Çerçeve çentikleri: haritanın kenarındaki ölçü işaretleri */}
            <span className="centik centik-ust" aria-hidden="true" />
            <span className="centik centik-sol" aria-hidden="true" />
          </div>
        </div>

        <div className="rota-satiri">
          <button type="button" className="oynat" onClick={() => dispatch({ type: 'toggle' })} aria-pressed={player.playing}>
            <span className={player.playing ? 'oynat-simge durdur' : 'oynat-simge'} aria-hidden="true" />
            {player.playing ? ui.durdur : ui.oynat}
          </button>
          <AdimCizgisi player={player} dispatch={dispatch} basliklar={basliklar} kisalar={kisalar} ui={ui} />
        </div>
        <span className="gizli">{ui.klavye}</span>
      </div>

      <div className="sag">
        <section className="adim-karti" aria-labelledby={`${kimlik}-adim`}>
          <p className="adim-sayaci">
            {doldur(ui.adimSayaci, { n: player.step + 1, toplam: adimlar.length })}
            <span className="adim-kisa"> {kisalar[player.step]}</span>
          </p>
          <h2 id={`${kimlik}-adim`}>{baslik}</h2>
          <p className="aciklama" aria-live="polite">
            {aciklama}
          </p>
          {uretim.uyari && metin.uyarilar[uretim.uyari] && (
            <p className="uyari" role="status">
              {metin.uyarilar[uretim.uyari]}
            </p>
          )}
          {secilebilir && (
            <div className="secim-kutusu" aria-live="polite">
              {secimBilgi ? (
                <>
                  <div className="secim-ust">
                    <span className="secim-etiketi">{ui.secim}</span>
                    <button type="button" className="secim-kapat" onClick={() => setSecim(null)} aria-label={ui.kapat}>
                      ×
                    </button>
                  </div>
                  <p className="secim-basligi">{secimBilgi.baslik}</p>
                  <ul>
                    {secimBilgi.satirlar.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="secim-ipucu">{ui.secimIpucu}</p>
              )}
            </div>
          )}
          <div className="adim-dugmeleri">
            <button type="button" className="geri" onClick={() => dispatch({ type: 'prev' })} disabled={player.step === 0}>
              {ui.geri}
            </button>
            {player.step < son ? (
              <button
                type="button"
                className="ileri"
                onClick={() => dispatch({ type: 'next' })}
                aria-label={`${ui.siradaki}: ${basliklar[player.step + 1] ?? ''}`}
              >
                <span>{ui.siradaki}</span>
                <small>{kisalar[player.step + 1]}</small>
              </button>
            ) : sonrakiKonu?.var ? (
              <a className="ileri dugme" href={sonrakiKonu.adres}>
                <span>{ui.siradakiKonu}</span>
                <small>{sonrakiKonu.ad}</small>
              </a>
            ) : (
              <button type="button" className="ileri" disabled>
                <span>{sonrakiKonu ? ui.siradakiKonu : ui.sonAdim}</span>
                {sonrakiKonu && <small>{`${sonrakiKonu.ad}, ${ui.yakinda}`}</small>}
              </button>
            )}
          </div>
        </section>

        <section
          className={panelAcik ? 'sekme-karti acik' : 'sekme-karti'}
          aria-label={ui.panel}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && panelAcik) paneliKapat();
          }}
        >
          <div className="sekme-ust">
            <div role="tablist" aria-label={ui.panel} className="sekme-satiri">
              {SEKMELER.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  id={`${kimlik}-sekme-${s}`}
                  aria-selected={sekme === s}
                  aria-controls={`${kimlik}-panel`}
                  tabIndex={sekme === s ? 0 : -1}
                  onClick={() => {
                    setSekme(s);
                    setPanelAcik(true);
                  }}
                  onKeyDown={(e) => sekmeTusu(e, s)}
                  title={sekmeAdi[s]}
                >
                  {ui.sekmeKisa[s]}
                </button>
              ))}
            </div>
            <button type="button" className="sekme-kapat" onClick={paneliKapat} aria-label={ui.kapat}>
              ×
            </button>
          </div>
          <div className="panel-govde" role="tabpanel" id={`${kimlik}-panel`} aria-labelledby={`${kimlik}-sekme-${sekme}`} tabIndex={-1} ref={panel}>
            {sekme === 'kod' && <KodPaneli kod={kod} girdi={girdi} anahtar={anahtar} degerler={degerler} colab={colab} ui={ui} dil={dil} />}
            {sekme === 'hesap' &&
              metin.hesap.map((satir, i) => (
                <p key={i} className="hesap-satiri">
                  {doldur(satir, doldurulan, dil)}
                </p>
              ))}
            {sekme === 'dene' && (
              <form className="kendin-dene" onSubmit={yenidenUret} noValidate>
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
            )}
            {sekme === 'cozum' && (
              <CozumluSoru soru={props.cozumluSoru.soru} adimlar={props.cozumluSoru.adimlar} cevap={props.cozumluSoru.cevap} dil={dil} />
            )}
            {sekme === 'sina' && <KendiniSina sorular={props.sorular} dil={dil} />}
            {sekme === 'kaynak' && (
              <div className="kaynak-paneli">
                {props.onKosul.length > 0 && (
                  <>
                    <h3>{ui.oncekiBil}</h3>
                    <ul className="ilgili-liste">
                      {props.onKosul.map((b) => (
                        <li key={b.adres}>{b.var ? <a href={b.adres}>{b.ad}</a> : <span>{b.ad}</span>}</li>
                      ))}
                    </ul>
                  </>
                )}
                <h3>{ui.kitaptaNerede}</h3>
                <ul className="kaynaklar">
                  {props.kaynaklar.map((k, i) => (
                    <li key={i}>
                      {k.eser}
                      {k.bolum && <>, {doldur(ui.bolum, { bolum: k.bolum })}</>}: <span lang="en">{k.baslik}</span>
                    </li>
                  ))}
                </ul>
                {(props.onceki || props.sonraki) && (
                  <p className="kaynak-gezinme">
                    {props.onceki && (props.onceki.var ? <a href={props.onceki.adres}>← {props.onceki.ad}</a> : <span>← {props.onceki.ad}</span>)}
                    {props.sonraki && (props.sonraki.var ? <a href={props.sonraki.adres}>{props.sonraki.ad} →</a> : <span>{props.sonraki.ad} →</span>)}
                  </p>
                )}
                {props.ilgili.length > 0 && (
                  <>
                    <h3>{ui.ilgili}</h3>
                    <ul className="ilgili-liste">
                      {props.ilgili.map((b) => (
                        <li key={b.adres}>{b.var ? <a href={b.adres}>{b.ad}</a> : <span>{b.ad}</span>}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
        {panelAcik && <div className="sekme-perdesi" onClick={paneliKapat} aria-hidden="true" />}
      </div>
    </section>
  );
}
