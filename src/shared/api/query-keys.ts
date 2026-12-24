/**
 * Every TanStack Query key in the app. Invalidate by these prefixes, never by
 * hand-written arrays, so a refresh always reaches the queries it means to.
 */
export const queryKeys = {
  /** Public market data; the same for every visitor. */
  listings: {
    all: ["listings"] as const,
    detail: (listingId: string) => ["listings", listingId] as const,
    /** The newest listing of every category on one side, for the home page. */
    latestPerCategory: (intent: string) => ["listings", "latest-per-category", intent] as const,
    /** One page of the browse page's results, for its query string. */
    browse: (query: string) => ["listings", "browse", query] as const,
    /** Which listings carry the "New" ribbon. */
    newIds: ["listings", "new-ids"] as const,
    /** Listing, product and location counts per category. */
    options: ["listings", "options"] as const,
  },
  catalog: ["catalog"] as const,
  bankForex: ["catalog", "forex", "latest"] as const,
  bankForexHistory: ["catalog", "forex", "history"] as const,
  /** The public consumer price board for one place, and one item across places. */
  priceBoard: (location: string) => ["consumer-prices", "board", location] as const,
  itemPrices: (itemId: string, months: number) =>
    ["consumer-prices", "item", itemId, months] as const,
  /** Staff view of the catalog, including retired products. */
  staffCatalog: ["catalog", "staff"] as const,
  /** Staff-only catalog extras; under "catalog" so product changes refresh them too. */
  attributes: ["catalog", "staff", "attributes"] as const,
  prices: ["catalog", "staff", "prices"] as const,
  content: {
    news: ["content", "news"] as const,
    newsPreview: (limit: number) => ["content", "news", "preview", limit] as const,
    newsPages: ["content", "news", "pages"] as const,
    tenders: ["content", "tenders"] as const,
    tendersPreview: (limit: number) => ["content", "tenders", "preview", limit] as const,
    tenderPages: ["content", "tenders", "pages"] as const,
    events: ["content", "events"] as const,
    eventsPreview: (limit: number) => ["content", "events", "preview", limit] as const,
    eventPages: ["content", "events", "pages"] as const,
    newsComments: (postId: string) => ["content", "news", "comments", postId] as const,
    posts: (kind: "News" | "Tender" | "Event" = "News") =>
      ["content", "admin", "posts", kind] as const,
    exchangeRates: ["content", "admin", "exchange-rates"] as const,
    newsStatistics: (days: number) => ["content", "admin", "news-statistics", days] as const,
    postStatistics: (days: number, postId: string) =>
      ["content", "admin", "news-statistics", days, postId] as const,
    resources: ["content", "admin", "resources"] as const,
    publicResources: ["content", "resources"] as const,
    /** The Resources page as one account (or a visitor) sees it: access differs per trader. */
    resourcesFor: (accountId: string | null) =>
      ["content", "resources", accountId ?? "visitor"] as const,
  },
  /** Administration data; also removed whenever the signed-in account changes. */
  admin: {
    all: ["admin"] as const,
    users: (filters: object) => ["admin", "users", filters] as const,
    activity: (filters: object) => ["admin", "activity", filters] as const,
    interactions: (filters: object) => ["admin", "interactions", filters] as const,
    userOverview: (id: string) => ["admin", "user-overview", id] as const,
    overview: ["admin", "overview"] as const,
    /** The signed-in staff member's role and permissions. */
    access: ["admin", "access"] as const,
    roles: ["admin", "roles"] as const,
    listings: (status: string | null) => ["admin", "listings", status] as const,
    /** One page of a staff listing table, for its filters, search, sort and page. */
    listingSearch: (search: object) => ["admin", "listings", "search", search] as const,
    analytics: (days: number) => ["admin", "analytics", days] as const,
    userAnalytics: (days: number) => ["admin", "analytics", "users", days] as const,
    newsAnalytics: (days: number, postId?: string) =>
      ["admin", "analytics", "news", days, postId] as const,
    trends: (filters: object) => ["admin", "trends", filters] as const,
    verifications: ["admin", "verifications"] as const,
    resourceRequests: (status: string) => ["admin", "resource-requests", status] as const,
    contactMessages: (status: string) => ["admin", "contact-messages", status] as const,
    contactMessagesNew: ["admin", "contact-messages", "new-count"] as const,
    announcements: ["admin", "announcements"] as const,
    /** Quotations, offers or orders across the marketplace. */
    deals: (kind: string, filters: object) => ["admin", "deals", kind, filters] as const,
    alerts: (filters: object) => ["admin", "alerts", filters] as const,
    alertSummary: ["admin", "alerts", "summary"] as const,
    marketplaceSettings: ["admin", "marketplace-settings"] as const,
    /** Consumer prices: history pages, the grid's last prices, and the item and place lists. */
    consumerPrices: ["admin", "consumer-prices"] as const,
    consumerPriceHistory: (filters: object) =>
      ["admin", "consumer-prices", "history", filters] as const,
    consumerPricesLast: (locationId: string) =>
      ["admin", "consumer-prices", "last", locationId] as const,
    consumerPriceItems: ["admin", "consumer-prices", "items"] as const,
    consumerPriceLocations: ["admin", "consumer-prices", "locations"] as const,
  },
  /** The signed-in trader's own data; removed whenever the trader changes. */
  me: {
    all: ["me"] as const,
    dashboardAll: ["me", "dashboard"] as const,
    dashboard: (days: number) => ["me", "dashboard", days] as const,
    listings: ["me", "listings"] as const,
    contentSubmissions: ["me", "content-submissions"] as const,
    inquiries: ["me", "inquiries"] as const,
    /** Messages: kept under the inquiries key so any inquiry refresh reaches them too. */
    conversations: (box: string, search: string) =>
      ["me", "inquiries", "box", box, search] as const,
    unreadMessages: ["me", "inquiries", "unread"] as const,
    /** Orders made by acceptances, as buyer or seller. */
    orders: ["me", "orders"] as const,
    orderList: (role: string, status: string) => ["me", "orders", "list", role, status] as const,
    order: (id: string) => ["me", "orders", "detail", id] as const,
    conversation: (id: string) => ["me", "inquiries", "thread", id] as const,
    conversationMessages: (id: string) => ["me", "inquiries", "thread", id, "messages"] as const,
    kyc: ["me", "kyc"] as const,
    preferences: ["me", "preferences"] as const,
    alerts: ["me", "alerts"] as const,
    notifications: ["me", "notifications"] as const,
    announcements: ["me", "announcements"] as const,
    resourceRequests: ["me", "resource-requests"] as const,
    resourceEmail: ["me", "resource-email"] as const,
    interactions: ["me", "interactions"] as const,
    /** Quotations the trader sent; also refreshed with the listing quotations below. */
    quotations: ["me", "quotations"] as const,
    myQuotations: (status: string | null) => ["me", "quotations", "mine", status] as const,
    quotationUsage: ["me", "quotations", "usage"] as const,
    /** A listing's quotations as this trader sees them (their own, or all for the owner). */
    listingQuotations: (listingId: string) => ["me", "quotations", "listing", listingId] as const,
    /** The owner's view of every quotation on their buy request, per filter. */
    requestQuotations: (listingId: string, query?: object) =>
      query
        ? (["me", "quotations", "request", listingId, query] as const)
        : (["me", "quotations", "request", listingId] as const),
  },
};
