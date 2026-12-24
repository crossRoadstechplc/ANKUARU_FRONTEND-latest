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
  const rising = last > points[0]!;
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
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={rising ? "stroke-[#c2410c]" : "stroke-[#2a62c9]"}
      />
    </svg>
  );
}
