import type { CSSProperties } from "react";
import { MEMBERS, memberById } from "@/lib/config";

type Props = {
  id: string;
  /** true면 산타 모자를 쓰고 악기를 연주한다 */
  happy?: boolean;
  /** 원본 도트 한 칸이 화면에서 몇 px인지 */
  scale?: number;
  /** 작은 아이콘으로 쓸 때는 움직이지 않게 */
  still?: boolean;
};

export function Dumpling({ id, happy = false, scale = 2, still = false }: Props) {
  const m = memberById(id);
  if (!m) return null;
  // 다 같이 똑같이 움직이면 어색해서 사람마다 박자를 조금씩 민다.
  const beat = MEMBERS.indexOf(m) * -0.37;
  return (
    <span
      className="dumpling"
      data-happy={happy}
      data-still={still}
      style={{ "--s": scale, "--beat": `${beat}s` } as CSSProperties}
      aria-hidden
    >
      <i className="dumpling-body" style={{ backgroundImage: `url(/sprites/${m.flavor}-${happy ? "happy" : "idle"}.png)` }} />
      <i className="dumpling-prop" style={{ backgroundImage: `url(/sprites/prop-${m.prop}.png)` }} />
    </span>
  );
}

/** 음표 두 개가 번갈아 떠오른다 */
export function Notes() {
  return (
    <span className="notes" aria-hidden>
      <Sprite name="note1" w={7} h={8} />
      <Sprite name="note2" w={9} h={8} />
    </span>
  );
}

/* eslint-disable @next/next/no-img-element */
export function Sprite({ name, w, h, scale = 2, className }: { name: string; w: number; h: number; scale?: number; className?: string }) {
  return <img className={className} src={`/sprites/${name}.png`} alt="" width={w * scale} height={h * scale} aria-hidden />;
}

export function Bulb({ color, on, index = 0 }: { color: string; on: boolean; index?: number }) {
  return (
    <i
      className="bulb"
      data-on={on}
      style={{ backgroundImage: `url(/sprites/bulb-${on ? color : "off"}.png)`, animationDelay: `${(index % 3) * -0.6}s` }}
      aria-hidden
    />
  );
}

export const BULB_COLORS = ["red", "gold", "green", "blue", "pink"];

/** 화면 맨 위 장식 전구 */
export function Garland({ count = 9 }: { count?: number }) {
  return (
    <div className="garland" style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Bulb key={i} on color={BULB_COLORS[i % BULB_COLORS.length]} index={i} />
      ))}
    </div>
  );
}
