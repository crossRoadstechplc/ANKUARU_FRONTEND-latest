import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchTraderDashboard } from "@/features/dashboard/api/trader-dashboard.api";
import type { DashActivity, UserIoiRow } from "@/features/dashboard/data/dashboard";
import { useTraderInteractions } from "@/features/dashboard/hooks/use-trader-interactions";
import type { RangeDays } from "@/features/dashboard/lib/trader-stats";
import { useSession } from "@/features/auth/hooks/use-session";
import {
  fetchInquiries,
  fetchMyListings,
  updateInquiryStatus,
  type InquiryStatus,
  type InquiryWithContext,
  type ListingRecord,
} from "@/features/marketplace/api/marketplace.api";
import {
  ALL_PRODUCTS,
  getProductsForCategory,
} from "@/features/marketplace/data/commodity-taxonomy";
import type { CategoryId } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { localName } from "@/features/marketplace/data/commodity-taxonomy";
import { translate } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";
import { statusLabel } from "@/features/dashboard/components/ui/workspace";

const NO_INQUIRIES: InquiryWithContext[] = [];
const NO_LISTINGS: ListingRecord[] = [];

/** Inquiries the signed-in trader sent or received. */
export function useMyInquiries() {
  const signedIn = useSession().status === "signed-in";
  const query = useQuery({
    queryKey: queryKeys.me.inquiries,
    queryFn: fetchInquiries,
    enabled: signedIn,
  });
  return {
    ...query,
    inquiries: query.data ?? NO_INQUIRIES,
    // A disabled query stays "pending" forever; only a running first load counts.
    isPending: query.isLoading,
  };
}

/** Server aggregates for the signed-in trader's overview cards and charts. */
export function useTraderDashboard(days: RangeDays) {
  const signedIn = useSession().status === "signed-in";
  const query = useQuery({
    queryKey: queryKeys.me.dashboard(days),
    queryFn: () => fetchTraderDashboard(days),
    enabled: signedIn,
  });
  return {
    ...query,
    summary: query.data,
    isPending: query.isLoading,
  };
}

/** "export-coffee" → "Export Coffee"; free-text products are shown as stored. */
export function productName(
  listing: Pick<ListingRecord, "category" | "product"> & { product_name?: string | null },
) {
  // Older imports name the product "Export Coffee / ኤክስፖርት ቡና"; match on the English part.
  const [english = listing.product, amharic] = listing.product.split(" / ").map((part) => part.trim());
  const name = listing.product_name?.split(" / ")[0]?.trim();
  const products = getProductsForCategory(listing.category as CategoryId);
  const product = products.find(
    (p) =>
      p.id === listing.product ||
      p.name.toLowerCase() === (name ?? english).toLowerCase(),
  );
  if (product) return localName(product);
  return localName({ name: name || english, nameAm: amharic });
}

/** The signed-in trader's listings in every status, with received inquiry counts. */
export function useMyListingRows() {
  const signedIn = useSession().status === "signed-in";
  const { language } = useLanguage();
  const listings = useQuery({
    queryKey: queryKeys.me.listings,
    queryFn: fetchMyListings,
    enabled: signedIn,
  });

  const rows = useMemo((): UserIoiRow[] => {
    return (listings.data ?? []).map((listing) => ({
      id: listing.id,
      reference: listing.reference,
      intent: listing.intent,
      product: productName(listing),
      quantity: listing.quantity ?? translate("market.na"),
      status: listing.status as UserIoiRow["status"],
      inquiries: listing.inquiries_count ?? 0,
      quotations: listing.quotation_count ?? 0,
      newQuotations: listing.new_quotation_count ?? 0,
      fulfillment: listing.fulfillment ?? "open",
      views: listing.views ?? 0,
      postedAt: listing.created_at,
    }));
    // Product names follow the interface language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listings.data, language]);

  return {
    rows,
    listings: listings.data ?? NO_LISTINGS,
    isPending: listings.isLoading,
    isFetching: listings.isFetching,
    error: listings.error,
    refetch: listings.refetch,
  };
}

/** Headline numbers for the dashboard overview. */
export function useTraderKpis(userId: string | undefined) {
  const { rows } = useMyListingRows();
  const { inquiries } = useMyInquiries();
  const received = inquiries.filter((inquiry) => inquiry.seller_id === userId);
  return {
    activeIois: rows.filter((row) => row.status === "Active" || row.status === "Closing Soon")
      .length,
    inquiriesIn: received.length,
    inquiriesOut: inquiries.filter((inquiry) => inquiry.buyer_id === userId).length,
  };
}

/** An inquiry's product id as a name, falling back to what was stored. */
export function inquiryProduct(inquiry: Pick<InquiryWithContext, "listing_product">) {
  const product = ALL_PRODUCTS.find((item) => item.id === inquiry.listing_product);
  return product ? localName(product) : inquiry.listing_product;
}

/** The other party's name, from the signed-in trader's side of the inquiry. */
export function counterpartName(inquiry: InquiryWithContext, userId: string | undefined) {
  const incoming = inquiry.seller_id === userId;
  return (incoming ? inquiry.buyer_name : inquiry.seller_name) ?? translate("desk.trader");
}

/**
 * What has happened on the trader's account, newest first: listings they
 * posted and inquiries they received or sent.
 */
export function useTraderActivity(): { items: DashActivity[]; isPending: boolean } {
  const { user } = useSession();
  const { rows, isPending } = useMyListingRows();
  const { inquiries, isPending: inquiriesPending } = useMyInquiries();
  const interactions = useTraderInteractions();
  const { language } = useLanguage();

  const items = useMemo(() => {
    const posted: DashActivity[] = rows.map((row) => ({
      id: `post-${row.id}`,
      kind: "post",
      title: translate("desk.youPosted", { reference: row.reference }),
      detail: translate(row.intent === "buy" ? "desk.buyingProduct" : "desk.sellingProduct", {
        product: row.product,
        status: statusLabel(row.status),
      }),
      at: row.postedAt,
      intent: row.intent,
    }));
    const messages: DashActivity[] = inquiries.map((inquiry) => {
      const incoming = inquiry.seller_id === user?.id;
      const subject = [inquiry.listing_reference, inquiryProduct(inquiry)]
        .filter(Boolean)
        .join(" · ");
      const name = counterpartName(inquiry, user?.id);
      return {
        id: `inquiry-${inquiry.id}`,
        kind: incoming ? "inquiry" : "reply",
        title: translate(incoming ? "desk.sentYouInquiry" : "desk.youContacted", { name }),
        detail: subject || translate("desk.listing"),
        at: inquiry.created_at,
        onMyListing: incoming,
      };
    });
    return [...posted, ...messages, ...interactions.items].sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, inquiries, interactions.items, user?.id, language]);

  return { items, isPending: isPending || inquiriesPending || interactions.isPending };
}

export const INQUIRY_STATUSES: InquiryStatus[] = ["New", "Responded", "Resolved", "Closed"];

/** Changes an inquiry's status and reloads the trader's inquiries. */
export function useInquiryStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InquiryStatus }) =>
      updateInquiryStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
    },
  });
}
