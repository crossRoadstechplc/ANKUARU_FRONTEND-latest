import { cn } from "@/shared/lib/utils";

const FLAKES = 36;

/** A fixed, index-based spread: the same on the server and in the browser, so no hydration mismatch. */
function spread(index: number, salt: number) {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Light snow drifting down over its (relative) parent. Decorative only: hidden
 * from screen readers, never catches clicks, and off for reduced motion.
 */
export function Snowfall({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("ank-snow pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {Array.from({ length: FLAKES }, (_, i) => {
        const size = 3 + spread(i, 1) * 5;
        return (
          <span
            key={i}
            className="ank-snowflake"
            style={{
              left: `${spread(i, 2) * 100}%`,
              width: size,
              height: size,
              opacity: 0.45 + spread(i, 3) * 0.45,
              animationDuration: `${9 + spread(i, 4) * 10}s, ${3 + spread(i, 5) * 3}s`,
              animationDelay: `${-spread(i, 6) * 18}s, ${-spread(i, 7) * 4}s`,
            }}
          />
        );
      })}
    </div>
  );
}
