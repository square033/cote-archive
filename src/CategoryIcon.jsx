// 유형 아이콘 — 유형마다 고유한 텍스처를 입힌 타일 + 흰색 글리프
// 레이어 순서: 바탕 그라데이션 → 텍스처 → 윗면 하이라이트 → 아래 음영 → 글리프
// 텍스처는 가장자리로 갈수록 사라진다. 모서리에서 무늬가 잘리면 거칠게 보이기 때문.
// 배지처럼 작게 쓰일 때(DETAIL_MIN 미만)는 뭉개지지 않도록 텍스처와 글리프 그림자를 생략한다.
import { useId } from "react";

const DETAIL_MIN = 28;

const TILES = {
  // 등고선 — 길을 찾아 나가는 탐색
  dfs: {
    from: "#F9AFC4", to: "#E26C90",
    texture: { w: 24, h: 8, node: <path d="M0 4 Q6 0 12 4 T24 4" fill="none" stroke="#fff" strokeWidth="1.1" /> },
    glyph: (
      <>
        <path d="M24 17v5M24 22l-8 6M24 22l8 6" />
        <circle cx="24" cy="14.5" r="3.5" fill="currentColor" />
        <circle cx="15" cy="31" r="3.5" fill="currentColor" />
        <circle cx="33" cy="31" r="3.5" fill="currentColor" />
      </>
    ),
  },
  // 사선 결 — 반으로 자르는 분할
  dnc: {
    from: "#C4B2F8", to: "#8A6CDE",
    texture: { w: 6, h: 6, node: <path d="M-1 7L7 -1M-1 1L1 -1M5 7L7 5" stroke="#fff" strokeWidth="1" /> },
    glyph: (
      <>
        <rect x="12" y="15" width="9" height="18" rx="3" fill="currentColor" />
        <rect x="27" y="15" width="9" height="18" rx="3" fill="currentColor" />
        <path d="M24 12v3M24 20v3M24 28v3M24 35v1" strokeWidth="2" />
      </>
    ),
  },
  // 동심원 — 범위를 좁혀 가는 이진 탐색
  bin: {
    from: "#93E2C5", to: "#35B18B",
    texture: {
      w: 48, h: 48,
      node: <g fill="none" stroke="#fff" strokeWidth="1.1">{[7, 12, 17, 22, 27, 32].map((r) => <circle key={r} cx="24" cy="24" r={r} />)}</g>,
    },
    glyph: (
      <>
        <path d="M17 14h-4v20h4M31 14h4v20h-4" />
        <circle cx="24" cy="24" r="4" fill="currentColor" />
      </>
    ),
  },
  // 설탕 알갱이 — 매 순간 가장 좋은 것을 집는 그리디
  greedy: {
    from: "#FFD39E", to: "#EC9D50",
    texture: {
      w: 9, h: 9,
      node: <g fill="#fff"><circle cx="2" cy="2" r="1.1" /><circle cx="6.5" cy="6.5" r="0.8" /></g>,
    },
    glyph: (
      <>
        <rect x="12" y="27" width="6" height="8" rx="2" fill="currentColor" />
        <rect x="21" y="21" width="6" height="14" rx="2" fill="currentColor" />
        <rect x="30" y="13" width="6" height="22" rx="2" fill="currentColor" />
      </>
    ),
  },
  // 모눈 — 표를 채워 나가는 DP
  dp: {
    from: "#A3CBFF", to: "#4F92F0",
    texture: { w: 6, h: 6, node: <path d="M0 .5H6M.5 0V6" stroke="#fff" strokeWidth="0.9" /> },
    glyph: (
      <>
        <rect x="13" y="13" width="9.5" height="9.5" rx="2.5" fill="currentColor" />
        <rect x="25.5" y="13" width="9.5" height="9.5" rx="2.5" fill="currentColor" />
        <rect x="13" y="25.5" width="9.5" height="9.5" rx="2.5" fill="currentColor" />
        <rect x="26.5" y="26.5" width="7.5" height="7.5" rx="2" strokeWidth="2" />
      </>
    ),
  },
  // 크라프트지 결 — 이것저것 담는 상자
  etc: {
    from: "#C3CBD5", to: "#828E9D",
    texture: { w: 11, h: 7, node: <path d="M0 1.5h5M7 3.5h4M2 5.5h5" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" /> },
    glyph: (
      <>
        <rect x="12" y="14" width="24" height="7" rx="2.5" fill="currentColor" />
        <path d="M14.5 24v8a2.5 2.5 0 0 0 2.5 2.5h14a2.5 2.5 0 0 0 2.5-2.5v-8M21 27h6" />
      </>
    ),
  },
};

export default function CategoryIcon({ id, size = 44, style }) {
  const uid = useId();
  const t = TILES[id] || TILES.etc;
  const detailed = size >= DETAIL_MIN;
  const ref = (name) => `${uid}${name}`;
  const url = (name) => `url(#${ref(name)})`;
  const glyphProps = { fill: "none", stroke: "currentColor", strokeWidth: 2.8, strokeLinecap: "round", strokeLinejoin: "round" };

  return (
    <svg
      width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false"
      style={{ display: "block", flexShrink: 0, borderRadius: size * 0.3125, boxShadow: detailed ? `0 6px 14px -4px ${t.to}80` : "none", ...style }}
    >
      <defs>
        <clipPath id={ref("clip")}><rect width="48" height="48" rx="15" /></clipPath>
        <linearGradient id={ref("base")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.from} /><stop offset="1" stopColor={t.to} />
        </linearGradient>
        {detailed && (
          <>
            <pattern id={ref("tex")} width={t.texture.w} height={t.texture.h} patternUnits="userSpaceOnUse">{t.texture.node}</pattern>
            <radialGradient id={ref("fade")}>
              <stop offset="0.55" stopColor="#fff" /><stop offset="0.95" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id={ref("mask")}><rect width="48" height="48" fill={url("fade")} /></mask>
            <linearGradient id={ref("shine")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.7" stopColor={t.to} stopOpacity="0" />
              <stop offset="1" stopColor={t.to} stopOpacity="0.55" />
            </linearGradient>
          </>
        )}
      </defs>
      <g clipPath={url("clip")}>
        <rect width="48" height="48" fill={url("base")} />
        {detailed && <rect width="48" height="48" fill={url("tex")} opacity="0.34" mask={url("mask")} />}
        {detailed && <rect width="48" height="48" fill={url("shine")} />}
      </g>
      {detailed && <g {...glyphProps} transform="translate(0 1.6)" style={{ color: "#1B2433" }} opacity="0.16">{t.glyph}</g>}
      <g {...glyphProps} style={{ color: "#fff" }}>{t.glyph}</g>
    </svg>
  );
}
