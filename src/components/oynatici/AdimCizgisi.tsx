import type { PlayerAction, PlayerState } from '@root101/cekirdek';
import type { UiMetni } from '@/i18n/ui.ts';

interface Props {
  readonly player: PlayerState;
  readonly dispatch: (a: PlayerAction) => void;
  // Adım kartındaki uzun başlıklar ekran okuyucu için, kısa adlar çizginin altında görünmek için.
  readonly basliklar: readonly string[];
  readonly kisalar: readonly string[];
  readonly ui: UiMetni;
}

// Sahnenin altındaki numaralı adım çizgisi. Adımları birleştiren çizgi her maddenin ::before öğesidir;
// tıklamayı engellemesin diye pointer-events: none taşır ve düğmenin altında kalır.
export default function AdimCizgisi({ player, dispatch, basliklar, kisalar, ui }: Props) {
  return (
    <ol className="adim-cizgisi" aria-label={ui.adimlar}>
      {kisalar.map((k, i) => (
        <li key={i} className={i <= player.step ? 'gecildi' : undefined}>
          <button
            type="button"
            aria-current={i === player.step ? 'step' : undefined}
            aria-label={`${i + 1}. ${basliklar[i] ?? k}`}
            onClick={() => dispatch({ type: 'goto', step: i })}
          >
            <span className="adim-no" aria-hidden="true">
              {i + 1}
            </span>
            <span className="adim-ad" aria-hidden="true">
              {k}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
