/**
 * Interface text in English and Amharic. Add a key to `en` first; the `am` object
 * must have the same keys (TypeScript checks this).
 */
export const en = {
  // Header
  "nav.home": "Home",
  "nav.post": "Post a listing",
  "nav.resources": "Resources",
  "nav.buy": "Buy",
  "nav.sell": "Sell",
  "nav.market": "Marketplace",
  "nav.news": "News",
  "nav.insights": "Insights",
  "header.account": "Account",
  "header.signIn": "Sign in",
  "header.search": "Search the market",
  "header.language": "Language",
  "header.dashboard": "Trader dashboard",
  "header.profile": "Profile",
  "header.signOut": "Sign out",

  // Landing page
  "hero.readStory": "Read the story",
  "hero.exploreMore": "Explore more",
  "hero.exploreMoreLabel": "Explore more: scroll down to the next section",
  "market.titleBefore": "Explore the ",
  "market.titleAccent": "market",
  "market.titleAfter": "",
  "market.iWantToBuy": "I want to Buy",
  "market.iWantToSell": "I want to Sell",
  "market.all": "All",
  "market.categories": "Categories",
  "market.noneYetSell": "No sell offers yet",
  "market.noneYetBuy": "No buy requests yet",
  "market.noneYetHint": "New listings will show up here as soon as they're posted.",
  "market.noneInCategory": "Nothing in this category",
  "market.noneInCategoryHint": "Pick a different category to see more.",
  "market.showAll": "Show all",
  "invite.text":
    "Sign in to browse coffee, sesame, pulses, spices and grains, see prices and contact traders. It's free and takes a minute.",
  "invite.heading": "Sign in to view the marketplace",
  "invite.button": "Sign in or create account",

  // Listing cards
  "card.viewDetails": "View details",
  "card.save": "Save",
  "card.saved": "Saved",
  "card.priceLocked": "Sign in to see price",
  "card.priceLockedShort": "Sign in",
  "card.examplePhoto": "Example photo",
  "status.Active": "Active",
  "status.Closing Soon": "Closing soon",
  "status.Expired": "Expired",
  "status.Closed": "Closed",

  // Latest offers
  "latest.title": "Latest offers",
  "latest.live": "Newest listings, updated live",
  "latest.seeAll": "See all offers →",
  "latest.forSale": "For sale",
  "latest.wanted": "Wanted",
  "latest.new": "New",

  // News strip
  "news.title": "Market news",
  "news.all": "All news →",
} as const;

export type MessageKey = keyof typeof en;

export const am: Record<MessageKey, string> = {
  "nav.home": "መነሻ",
  "nav.post": "ዝርዝር ይለጥፉ",
  "nav.resources": "መረጃዎች",
  "nav.buy": "ግዛ",
  "nav.sell": "ሽጥ",
  "nav.market": "ገበያ",
  "nav.news": "ዜና",
  "nav.insights": "ትንታኔ",
  "header.account": "መለያ",
  "header.signIn": "ይግቡ",
  "header.search": "ገበያውን ይፈልጉ",
  "header.language": "ቋንቋ",
  "header.dashboard": "የነጋዴ ዳሽቦርድ",
  "header.profile": "መገለጫ",
  "header.signOut": "ውጣ",

  "hero.readStory": "ዜናውን ያንብቡ",
  "hero.exploreMore": "ተጨማሪ ያስሱ",
  "hero.exploreMoreLabel": "ተጨማሪ ያስሱ፦ ወደ ቀጣዩ ክፍል ወደ ታች ይሸብልሉ",
  "market.titleBefore": "",
  "market.titleAccent": "ገበያውን",
  "market.titleAfter": " ያስሱ",
  "market.iWantToBuy": "መግዛት እፈልጋለሁ",
  "market.iWantToSell": "መሸጥ እፈልጋለሁ",
  "market.all": "ሁሉም",
  "market.categories": "ምድቦች",
  "market.noneYetSell": "እስካሁን የሽያጭ ቅናሽ የለም",
  "market.noneYetBuy": "እስካሁን የግዢ ጥያቄ የለም",
  "market.noneYetHint": "አዳዲስ ዝርዝሮች እንደተለጠፉ እዚህ ይታያሉ።",
  "market.noneInCategory": "በዚህ ምድብ ውስጥ ምንም የለም",
  "market.noneInCategoryHint": "ተጨማሪ ለማየት ሌላ ምድብ ይምረጡ።",
  "market.showAll": "ሁሉንም አሳይ",
  "invite.text":
    "ቡና፣ ሰሊጥ፣ ጥራጥሬ፣ ቅመማ ቅመም እና እህል ለማሰስ፣ ዋጋዎችን ለማየት እና ነጋዴዎችን ለማግኘት ይግቡ። ነፃ ነው፤ አንድ ደቂቃ ብቻ ይወስዳል።",
  "invite.heading": "ገበያውን ለማየት ይግቡ",
  "invite.button": "ይግቡ ወይም መለያ ይፍጠሩ",

  "card.viewDetails": "ዝርዝር ይመልከቱ",
  "card.save": "አስቀምጥ",
  "card.saved": "ተቀምጧል",
  "card.priceLocked": "ዋጋ ለማየት ይግቡ",
  "card.priceLockedShort": "ይግቡ",
  "card.examplePhoto": "ናሙና ፎቶ",
  "status.Active": "ንቁ",
  "status.Closing Soon": "በቅርቡ ይዘጋል",
  "status.Expired": "ጊዜው ያለፈበት",
  "status.Closed": "ተዘግቷል",

  "latest.title": "የቅርብ ጊዜ ቅናሾች",
  "latest.live": "አዳዲስ ዝርዝሮች፣ በቀጥታ የሚዘመኑ",
  "latest.seeAll": "ሁሉንም ቅናሾች ይመልከቱ →",
  "latest.forSale": "ለሽያጭ",
  "latest.wanted": "ይፈለጋል",
  "latest.new": "አዲስ",

  "news.title": "የገበያ ዜና",
  "news.all": "ሁሉም ዜና →",
};
