import { Pause, Play } from "lucide-react";

import { btnGhost } from "@/features/admin/components/page/buttons";
import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import { cn } from "@/shared/lib/utils";

/** Pauses or resumes the dashboard's background refresh. */
export function LiveToggle() {
  const live = useAdminUiStore((state) => state.liveUpdates);
  const toggle = useAdminUiStore((state) => state.toggleLiveUpdates);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={live}
      title={live ? "Pause live updates" : "Resume live updates"}
      className={cn(btnGhost, live && "text-t-success hover:text-t-success")}
    >
      <span className="relative flex h-2 w-2" aria-hidden>
        {live && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-t-success opacity-60 motion-reduce:animate-none" />
        )}
        <span
          className={cn(
            "relative inline-flex h-2 w-2 rounded-full",
            live ? "bg-t-success" : "bg-t-muted",
          )}
        />
      </span>
      {live ? "Live" : "Paused"}
      {live ? (
        <Pause className="h-3 w-3 opacity-70" aria-hidden />
      ) : (
        <Play className="h-3 w-3 opacity-70" aria-hidden />
      )}
    </button>
  );
}
