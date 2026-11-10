import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";

/** `ms` while live updates are on; `false` (no polling) when the admin paused them. */
export function useLiveInterval(ms: number) {
  return useAdminUiStore((state) => (state.liveUpdates ? ms : false));
}
