import type { CSSProperties } from "react";
import { MEMBERS } from "@/lib/config";
import { Dumpling, Notes, Sprite } from "./Dumpling";

type Props = {
  label: string;
  picked: string[];
  onPick: (id: string) => void;
  disabledId?: string;
  /** 여기 있는 사람만 찜통에 담는다 */
  candidates?: string[];
  /** false면 눈 쌓인 뚜껑이 닫힌 찜통 */
  open?: boolean;
  /** 뚜껑이 있던 찜통이면, 열릴 때 김이 확 나온다 */
  lidded?: boolean;
};

const PER_TIER = Math.ceil(MEMBERS.length / 2);

export function Steamer({ label, picked, onPick, disabledId, candidates, open = true, lidded = false }: Props) {
  const members = candidates ? MEMBERS.filter((m) => candidates.includes(m.id)) : MEMBERS;
  const tiers = Array.from({ length: Math.ceil(members.length / PER_TIER) }, (_, t) => members.slice(t * PER_TIER, (t + 1) * PER_TIER));
  return (
    <div className="steamer" data-open={open} data-opened={lidded && open} role="group" aria-label={label}>
      <div className="lid" aria-hidden>
        <Sprite name="lid" w={168} h={40} />
        <Sprite className="lid-snow" name="lid-snow" w={168} h={40} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} className="puff burst" style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
      {tiers.map((tier, t) => (
        <div className="tier" key={t} style={{ gridTemplateColumns: `repeat(${tier.length}, minmax(0, 1fr))` }}>
          <span className="vapor" aria-hidden>
            {[0, 1, 2].map((i) => (
              <i key={i} className="puff" style={{ "--i": i + t * 1.5 } as CSSProperties} />
            ))}
          </span>
          {tier.map((m, i) => {
            const on = picked.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                className="bun"
                aria-pressed={on}
                disabled={!open || m.id === disabledId}
                onClick={() => onPick(m.id)}
                style={{ "--i": t * tier.length + i } as CSSProperties}
              >
                <span className="bun-bed">
                  <span className="bun-pop">
                    {on && <Notes />}
                    {on && <i className="spark" />}
                    <Dumpling id={m.id} happy={on} />
                  </span>
                </span>
                <span className="bun-name">{m.name}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
