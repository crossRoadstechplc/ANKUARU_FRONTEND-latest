import { useLanguage } from "@/shared/i18n/use-language";

const WIDTH = 88;
const HEIGHT = 28;

/** A small trend line of an item's recent prices; nothing when there are fewer than two. */
export function Sparkline({ points }: { points: number[] }) {
  const { t } = useLanguage();
  if (points.length < 2) return <span className="inline-block w-[88px]" aria-hidden />;
  const low = Math.min(...points);
  const high = Math.max(...points);
  const span = high - low || 1;
  const step = WIDTH / (points.length - 1);
  const path = points
    .map((value, index) => {
      const x = index * step;
      const y = HEIGHT - 3 - ((value - low) / span) * (HEIGHT - 6);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const last = points.at(-1)!;
  // Like the change pills: a rise (dearer) in red, a fall (cheaper) in green, flat in grey.
  const tone = last > points[0]! ? "#dc2626" : last < points[0]! ? "#15803d" : "#8a8f98";
  const endY = HEIGHT - 3 - ((last - low) / span) * (HEIGHT - 6);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label={t("cprice.trendLabel", { count: points.length })}
      className="shrink-0 overflow-visible"
    >
      <path
        d={path}
        fill="none"
        stroke={tone}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={WIDTH} cy={endY} r={2.5} fill={tone} />
    </svg>
  );
}
