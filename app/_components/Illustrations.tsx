import type { ReactNode } from "react";

function Picture({ color, children }: { color: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 190"
      preserveAspectRatio="xMidYMid slice"
      className="h-24 w-full sm:h-36"
    >
      <rect width="300" height="190" fill={color} />
      {children}
    </svg>
  );
}

export function WebhookPicture() {
  return (
    <Picture color="#1c1466">
      <path
        d="M60 110C110 110 100 55 150 55M60 110C110 110 110 140 150 140M150 55C200 55 200 95 246 95M150 140C200 140 200 95 246 95"
        fill="none"
        stroke="#7e68ff"
        strokeWidth="2.5"
      />
      <circle cx="60" cy="110" r="17" fill="#ff8fa3" />
      <circle cx="150" cy="55" r="12" fill="#b9acff" />
      <circle cx="150" cy="140" r="12" fill="#b9acff" />
      <circle cx="246" cy="95" r="21" fill="#62d9ff" />
    </Picture>
  );
}

export function ReactPicture() {
  return (
    <Picture color="#07304f">
      {[0, 60, 120].map((angle) => (
        <ellipse
          key={angle}
          cx="150"
          cy="95"
          rx="78"
          ry="28"
          transform={`rotate(${angle} 150 95)`}
          fill="none"
          stroke="#5fd4ff"
          strokeWidth="3"
        />
      ))}
      <circle cx="150" cy="95" r="11" fill="#fff" />
    </Picture>
  );
}

export function DocumentsPicture() {
  return (
    <Picture color="#3b1470">
      <rect
        x="78"
        y="34"
        width="74"
        height="96"
        rx="8"
        fill="#7c4ddb"
        transform="rotate(-9 115 82)"
      />
      <rect x="112" y="28" width="74" height="96" rx="8" fill="#a98bff" />
      <path
        d="M126 50h46M126 66h46M126 82h30"
        stroke="#3b1470"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle
        cx="206"
        cy="98"
        r="28"
        fill="#3b1470"
        stroke="#ffc46b"
        strokeWidth="7"
      />
      <path
        d="M227 119l22 22"
        stroke="#ffc46b"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </Picture>
  );
}

export function SkylinePicture() {
  return (
    <Picture color="#1a2a78">
      <circle cx="232" cy="52" r="24" fill="#ffc46b" />
      <path
        d="M0 190V128h34v-22h30v30h26V92h34v98ZM200 190v-76h32v26h28v-36h40v86Z"
        fill="#3d55c9"
      />
      <path d="M134 190V58l20-22 20 22v132Z" fill="#a9c0ff" />
      <path d="M180 190V82l16-14v122Z" fill="#7d9bf5" />
      <path
        d="M146 74h16M146 90h16M146 106h16M146 122h16M146 138h16"
        stroke="#1a2a78"
        strokeWidth="4"
      />
    </Picture>
  );
}

/** The soft shapes behind the home page. */
export function Waves() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 900"
      preserveAspectRatio="none"
      className="absolute inset-0 -z-10 size-full"
    >
      <path
        d="M0 250C240 120 420 330 700 250S1060 30 1200 90V430C980 360 860 520 600 470S200 380 0 480Z"
        fill="var(--wave-1)"
      />
      <path
        d="M0 330C200 300 330 420 560 400S930 190 1200 260V470C1000 420 880 560 620 500S190 420 0 520Z"
        fill="var(--wave-2)"
        opacity=".7"
      />
    </svg>
  );
}
