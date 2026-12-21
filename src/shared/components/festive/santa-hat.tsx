import { cn } from "@/shared/lib/utils";

/** A small Santa hat, drawn to sit on the logo emblem's head. */
export function SantaHat({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 52"
      aria-hidden
      className={cn("pointer-events-none select-none drop-shadow-sm", className)}
    >
      {/* The red cone, drooping to the right. */}
      <path
        d="M8 38 C12 18 26 6 42 6 C52 6 58 14 56 26 C52 20 46 18 42 20 C46 26 48 32 48 38 Z"
        fill="#d62839"
      />
      <path
        d="M42 20 C46 26 48 32 48 38 L40 38 C40 30 39 25 42 20 Z"
        fill="#a4161a"
        opacity="0.55"
      />
      {/* The white fur band. */}
      <rect
        x="4"
        y="34"
        width="48"
        height="11"
        rx="5.5"
        fill="#fff"
        stroke="#d9d9d9"
        strokeWidth="1"
      />
      <rect x="4" y="40" width="48" height="5" rx="2.5" fill="#e6e6e6" />
      {/* The pompom. */}
      <circle cx="56" cy="28" r="6.5" fill="#fff" stroke="#d9d9d9" strokeWidth="1" />
      <circle cx="58" cy="30" r="3" fill="#e6e6e6" />
    </svg>
  );
}
