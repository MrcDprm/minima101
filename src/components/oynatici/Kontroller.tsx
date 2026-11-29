import type { PlayerAction, PlayerState } from '@root101/cekirdek';
import { doldur } from '@/lib/bicim.ts';
import type { UiMetni } from '@/i18n/ui.ts';

interface Props {
  readonly player: PlayerState;
  readonly dispatch: (a: PlayerAction) => void;
  readonly basliklar: readonly string[];
  readonly ui: UiMetni;
}

// Önceki, oynat ve sonraki düğmeleri, numaralı adım çubuğu ve sayaç.
export default function Kontroller({ player, dispatch, basliklar, ui }: Props) {
  const son = basliklar.length - 1;
  return (
    <div className="kontroller">
      <button type="button" onClick={() => dispatch({ type: 'prev' })} aria-label={ui.onceki} disabled={player.step === 0}>
        ←
      </button>
      <button type="button" className="oynat" onClick={() => dispatch({ type: 'toggle' })} aria-pressed={player.playing}>
        {player.playing ? ui.durdur : ui.oynat}
      </button>
      <button type="button" onClick={() => dispatch({ type: 'next' })} aria-label={ui.sonraki} disabled={player.step === son}>
        →
      </button>
      <ol className="adim-cubugu" aria-label={ui.adimlar}>
        {basliklar.map((b, i) => (
          <li key={i}>
            <button
              type="button"
              className={i < player.step ? 'gecildi' : undefined}
              aria-current={i === player.step ? 'step' : undefined}
              aria-label={`${i + 1}. ${b}`}
              onClick={() => dispatch({ type: 'goto', step: i })}
            />
          </li>
        ))}
      </ol>
      <span className="sayac">{doldur(ui.adimSayaci, { n: player.step + 1, toplam: basliklar.length })}</span>
    </div>
  );
}
