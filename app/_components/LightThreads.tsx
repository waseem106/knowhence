/** Where each thread starts, from the top of the picture down. */
const starts = [
  { x: 96, y: 14 },
  { x: 22, y: 84 },
  { x: 128, y: 140 },
  { x: 6, y: 208 },
  { x: 108, y: 274 },
  { x: 40, y: 340 },
  { x: 150, y: 402 },
];

function Side({ isRight }: { isRight?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 360 416"
      fill="none"
      className={`pointer-events-none absolute top-1/2 hidden h-[26rem] w-[22.5rem] -translate-y-1/2 xl:block ${
        isRight ? "left-full -scale-x-100" : "right-full"
      }`}
    >
      {starts.map(({ x, y }, index) => {
        const path = `M${x} ${y}C${x + 120} ${y} 210 208 360 208`;
        return (
          <g key={y}>
            <path d={path} stroke="var(--thread)" strokeWidth="1.25" />
            <path
              d={path}
              pathLength={1}
              stroke="var(--spark)"
              strokeWidth="2"
              strokeLinecap="round"
              className="spark"
              style={{ animationDelay: `${index * 0.85 + (isRight ? 0.4 : 0)}s` }}
            />
            <circle cx={x} cy={y} r="8" fill="var(--thread)" />
            <circle cx={x} cy={y} r="3" fill="var(--spark)" />
          </g>
        );
      })}
    </svg>
  );
}

/** Lines of light from many places that meet at the question box. */
export default function LightThreads() {
  return (
    <>
      <Side />
      <Side isRight />
    </>
  );
}
