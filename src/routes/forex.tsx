import { createFileRoute, redirect } from "@tanstack/react-router";

import { fetchBankForex } from "@/features/marketplace/api/forex.api";
import { bySize } from "@/features/marketplace/components/simple-home/home-bank-forex";
import { queryKeys } from "@/shared/api/query-keys";

/** There is no all-banks page: /forex opens the largest bank's page, which lists every bank. */
export const Route = createFileRoute("/forex")({
  // Rates need the session, which lives in the browser.
  ssr: false,
  loader: async ({ context }) => {
    let bank: string | undefined;
    try {
      const data = await context.queryClient.ensureQueryData({
        queryKey: queryKeys.bankForex,
        queryFn: fetchBankForex,
      });
      bank = [...(data.snapshot?.rates ?? [])].sort(bySize)[0]?.bank;
    } catch {
      bank = undefined;
    }
    // No rates (a visitor, whom the API refuses, or none yet): the home page's rates
    // section, which asks visitors to sign in.
    throw bank
      ? redirect({ to: "/forex/$bank", params: { bank } })
      : redirect({ to: "/", hash: "daily-bank-forex" });
  },
});
