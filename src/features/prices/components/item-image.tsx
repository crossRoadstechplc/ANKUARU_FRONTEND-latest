import { useState } from "react";

import type { PriceGroup } from "@/features/prices/api/prices.api";
import { GroupIcon } from "@/features/prices/components/group-icon";
import { GROUP_TINT } from "@/features/prices/lib/group-tint";
import { cn } from "@/shared/lib/utils";

/**
 * An item's photo, or its group's icon on the group colour when it has none
 * (or the photo fails to load). Decorative: the item's name is always beside it.
 */
export function ItemImage({
  src,
  group,
  className,
  iconClassName = "h-4.5 w-4.5",
}: {
  src: string | null | undefined;
  group: PriceGroup;
  /** Size and shape, e.g. "h-10 w-10 rounded-full". */
  className?: string;
  iconClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <span className={cn("block shrink-0 overflow-hidden bg-white", className)} aria-hidden>
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }
  return (
    <span
      className={cn("grid shrink-0 place-items-center", GROUP_TINT[group], className)}
      aria-hidden
    >
      <GroupIcon group={group} className={iconClassName} />
    </span>
  );
}
