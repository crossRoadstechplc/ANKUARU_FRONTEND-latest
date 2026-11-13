import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { BrandLogo } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

/**
 * A sign-in page: logo, title, form and one footer link on a plain background.
 * `variant` picks the console's colors: navy for admins, green for traders.
 */
export function AuthLayout({
  variant,
  title,
  footer,
  children,
  wide = false,
}: {
  variant: "admin" | "trader";
  /** A wider card for longer forms, such as registration. */
  wide?: boolean;
  title: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  const admin = variant === "admin";
  return (
    <main
      className={cn(
        "theme-digital flex min-h-dvh flex-col items-center justify-center bg-t-bg px-4 py-12 font-sans text-t-ink",
        admin ? "admin-console" : "trader-console",
      )}
    >
      <div
        className={cn("w-full transition-[max-width] duration-300", wide ? "max-w-lg" : "max-w-sm")}
      >
        <div className="mb-8 flex flex-col items-center gap-2">
          {/* Landing-page green on both consoles, whatever their own palette. */}
          <span className="theme-digital">
            <BrandLogo />
          </span>
        </div>

        <section className="rounded-xl border border-t-border bg-t-surface p-6 shadow-sm sm:p-8">
          <h1 className="text-center text-xl font-semibold tracking-tight">{title}</h1>
          {children}
        </section>

        <div className="mt-6 space-y-3 text-center text-sm text-t-muted">
          <div>{footer}</div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-medium text-t-muted transition-colors hover:bg-t-soft hover:text-t-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
