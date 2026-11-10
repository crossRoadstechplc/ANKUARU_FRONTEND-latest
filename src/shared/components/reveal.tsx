import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import { useReveal } from "@/shared/hooks/use-reveal";
import { cn } from "@/shared/lib/utils";

type RevealProps = {
  children: ReactNode;
  /** Stagger index → 70ms steps */
  delay?: number;
  /** Instant enter (hero) vs scroll-triggered */
  eager?: boolean;
} & HTMLAttributes<HTMLDivElement>;

export function Reveal({
  children,
  className,
  delay = 0,
  eager = false,
  style,
  ...props
}: RevealProps) {
  const { ref, className: revealClass } = useReveal<HTMLDivElement>({
    eager,
  });

  return (
    <div
      ref={ref}
      className={cn(revealClass, className)}
      style={
        {
          ...style,
          "--ank-reveal-delay": `${Math.max(0, delay) * 70}ms`,
        } as CSSProperties
      }
      {...props}
    >
      {children}
    </div>
  );
}
