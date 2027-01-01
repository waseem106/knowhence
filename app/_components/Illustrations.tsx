import type { ReactNode } from "react";

/** A small scene: deep colour, a soft light, and a drawing on top. */
function Picture({
  id,
  from,
  to,
  light,
  children,
}: {
  id: string;
  from: string;
  to: string;
  light: string;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 180"
      preserveAspectRatio="xMidYMid slice"
      className="size-full transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
    >
      <defs>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <radialGradient id={`${id}-light`}>
          <stop stopColor={light} stopOpacity=".75" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="180" fill={`url(#${id}-base)`} />
      <ellipse cx="205" cy="50" rx="170" ry="120" fill={`url(#${id}-light)`} />
      {children}
    </svg>
  );
}

export function WebhookPicture() {
  const lines =
    "M56 104C106 104 100 52 150 52S200 92 248 92M56 104C106 104 106 138 150 138S200 92 248 92";
  return (
    <Picture id="webhook" from="#150f4a" to="#3a1d9c" light="#7c5cff">
      <path d={lines} fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="10" />
      <path d={lines} fill="none" stroke="#b9acff" strokeWidth="2.5" />
      {[
        { x: 56, y: 104, size: 17, color: "#ff9db0" },
        { x: 150, y: 52, size: 11, color: "#d6ceff" },
        { x: 150, y: 138, size: 11, color: "#d6ceff" },
        { x: 248, y: 92, size: 20, color: "#7fe3ff" },
      ].map(({ x, y, size, color }) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={size + 10} fill={color} opacity=".18" />
          <circle cx={x} cy={y} r={size} fill={color} />
          <circle cx={x - size / 3} cy={y - size / 3} r={size / 3.5} fill="#fff" opacity=".7" />
        </g>
      ))}
    </Picture>
  );
}

export function ReactPicture() {
  return (
    <Picture id="react" from="#04192f" to="#0a4b70" light="#1fb6ff">
      {[0, 60, 120].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 150 90)`} fill="none">
          <ellipse cx="150" cy="90" rx="80" ry="29" stroke="#7fdcff" strokeOpacity=".2" strokeWidth="10" />
          <ellipse cx="150" cy="90" rx="80" ry="29" stroke="#7fdcff" strokeWidth="2.5" />
          <circle cx="230" cy="90" r="5" fill="#fff" />
        </g>
      ))}
      <circle cx="150" cy="90" r="24" fill="#7fdcff" opacity=".25" />
      <circle cx="150" cy="90" r="11" fill="#fff" />
    </Picture>
  );
}

export function DocumentsPicture() {
  return (
    <Picture id="documents" from="#260b4d" to="#6a1f9e" light="#d15cff">
      <rect x="82" y="40" width="74" height="98" rx="10" fill="#a26bff" opacity=".55" transform="rotate(-11 119 89)" />
      <rect x="112" y="32" width="78" height="102" rx="10" fill="#f3ebff" />
      <path d="M126 54h50M126 70h50M126 102h34" stroke="#b79be0" strokeWidth="5" strokeLinecap="round" />
      <path d="M126 86h44" stroke="#8b3dff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="200" cy="100" r="30" fill="#ffd08a" opacity=".22" />
      <circle cx="200" cy="100" r="25" fill="#fff" fillOpacity=".25" stroke="#ffc46b" strokeWidth="6" />
      <path d="M219 119l20 20" stroke="#ffc46b" strokeWidth="9" strokeLinecap="round" />
    </Picture>
  );
}

export function SkylinePicture() {
  return (
    <Picture id="skyline" from="#0d1550" to="#4a3fb8" light="#ff9a6b">
      <circle cx="222" cy="56" r="34" fill="#ffc46b" opacity=".25" />
      <circle cx="222" cy="56" r="22" fill="#ffd596" />
      <path d="M0 180v-44h30v-24h28v34h30v-22h30v56ZM196 180v-66h30v24h28v-38h46v80Z" fill="#1d2670" />
      <path d="M134 180V58l20-26 20 26v122Z" fill="#dfe5ff" />
      <path d="M154 32l20 26v122h-20Z" fill="#a9b8ff" />
      <path d="M180 180V82l18-16v114Z" fill="#7f92f0" />
      <path d="M142 74h8M142 90h8M142 106h8M142 122h8M142 138h8M142 154h8" stroke="#5a68c9" strokeWidth="4" />
    </Picture>
  );
}
