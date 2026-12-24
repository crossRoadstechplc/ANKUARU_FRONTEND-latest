import { Download, MessagesSquare } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { WsCard } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { counterpartName, inquiryProduct } from "@/features/dashboard/hooks/use-trader-desk";
import type { ConversationBox } from "@/features/negotiation/api/conversations.api";
import {
  ConversationList,
  type RoleFilter,
} from "@/features/negotiation/components/conversation-list";
import { ConversationThread } from "@/features/negotiation/components/conversation-thread";
import { useConversations } from "@/features/negotiation/hooks/use-conversations";
import { downloadCsv, toCsv } from "@/shared/lib/csv";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

export type MessagesSearch = { box?: "archived" };

export function validateMessagesSearch(search: Record<string, unknown>): MessagesSearch {
  return search["box"] === "archived" ? { box: "archived" } : {};
}

// The list and its thread are two routes; the filters carry over between them.
const remembered = { search: "", role: "all" as RoleFilter };

/** Debounces the search box so each keystroke is not a request. */
function useDebounced(value: string, delay = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/** Smallest height for the panels; below it the page scrolls instead. */
const MIN_PANEL_HEIGHT = 480;
/** The main area's bottom padding (py-6) and the card's top and bottom borders, kept below the panels. */
const BOTTOM_GAP = 24 + 2;

/**
 * The panels' height: from where they start to the bottom of the window, so
 * only the panels scroll, never the page. Measured, because what sits above
 * (topbar, breadcrumb, header) varies with the screen and language.
 */
function useFillHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      setHeight(Math.max(MIN_PANEL_HEIGHT, Math.floor(window.innerHeight - top - BOTTOM_GAP)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return { ref, height };
}

/**
 * Messages: conversations on the left, the open one on the right (with its
 * details on wide screens). On phones the list and the thread take turns.
 */
export function MessagesPage({
  selectedId,
  search: routeSearch,
  onBox,
}: {
  selectedId?: string;
  search: MessagesSearch;
  onBox: (box: ConversationBox) => void;
}) {
  const { t } = useLanguage();
  const { user } = useSession();
  const box: ConversationBox = routeSearch.box ?? "inbox";
  const [search, setSearch] = useState(remembered.search);
  const [role, setRole] = useState<RoleFilter>(remembered.role);
  const query = useDebounced(search.trim());
  const panels = useFillHeight();
  const conversations = useConversations(box, query);
  const rows = conversations.data ?? [];

  useEffect(() => {
    remembered.search = search;
    remembered.role = role;
  }, [search, role]);

  const exportCsv = () =>
    downloadCsv(
      `messages-${box}.csv`,
      toCsv(rows, [
        { header: t("msg.with"), value: (row) => counterpartName(row, user?.id) },
        { header: t("inq.listing"), value: (row) => row.listing_reference },
        { header: t("common.product"), value: (row) => inquiryProduct(row) },
        { header: t("msg.role.label"), value: (row) => row.my_role ?? "" },
        { header: t("common.status"), value: (row) => row.status },
        { header: t("msg.lastActivity"), value: (row) => row.last_message_at ?? row.created_at },
      ]),
    );

  return (
    <>
      {/* A short header: the panels below get the height. */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="truncate text-xl font-semibold tracking-tight text-t-ink">
          {t("dash.nav.messages")}
        </h1>
        <button
          type="button"
          onClick={exportCsv}
          disabled={rows.length === 0}
          className={cn(wsButton.default, "h-8 px-2.5", selectedId && "hidden lg:inline-flex")}
        >
          <Download className="h-4 w-4" aria-hidden /> {t("common.export")}
        </button>
      </div>
      <WsCard flush className="overflow-hidden">
        <div
          ref={panels.ref}
          style={panels.height ? { height: panels.height } : undefined}
          className={cn("flex", !panels.height && "h-[calc(100dvh-13rem)] min-h-[30rem]")}
        >
          <div
            className={cn(
              "w-full shrink-0 flex-col border-t-border lg:flex lg:w-80 lg:border-r",
              selectedId ? "hidden" : "flex",
            )}
          >
            <ConversationList
              box={box}
              onBox={onBox}
              search={search}
              onSearch={setSearch}
              role={role}
              onRole={setRole}
              conversations={rows}
              isPending={conversations.isPending}
              error={conversations.error}
              selectedId={selectedId}
            />
          </div>
          <div className={cn("min-w-0 flex-1 flex-col", selectedId ? "flex" : "hidden lg:flex")}>
            {selectedId ? (
              <ConversationThread key={selectedId} id={selectedId} box={box} />
            ) : (
              <div className="grid flex-1 place-items-center p-8 text-center">
                <div>
                  <MessagesSquare className="mx-auto h-10 w-10 text-t-muted/60" aria-hidden />
                  <p className="mt-3 font-medium text-t-ink">{t("msg.pick")}</p>
                  <p className="mt-1 text-sm text-t-muted">{t("msg.pickText")}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </WsCard>
    </>
  );
}
