export type Tender = {
  id: string;
  title: string;
  description: string;
  issuer: string;
  region: string;
  deadline: string;
  status: "Open" | "Closed";
  image: string;
};

export type TradeEvent = {
  id: string;
  title: string;
  description: string;
  organiser: string;
  location: string;
  date: string;
  status: "Upcoming" | "Past";
  image: string;
};

export const tenders: Tender[] = [
  {
    id: "t1",
    title: "Coffee supply for export — 500 MT",
    description: "Procurement of washed Sidama Arabica coffee for international export contracts.",
    issuer: "Ethiopian Coffee & Tea Authority",
    region: "Sidama",
    deadline: "Dec 15, 2026",
    status: "Open",
    image: "/hero/coffee.jpg",
  },
  {
    id: "t2",
    title: "Sesame seed procurement — 200 MT",
    description: "Bulk purchase of white humera sesame for export to Asian markets.",
    issuer: "Tigray Agricultural Bureau",
    region: "Tigray",
    deadline: "Jan 10, 2027",
    status: "Open",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "t3",
    title: "Teff grain bulk purchase — 1,000 MT",
    description: "National food security procurement of white and mixed teff grain.",
    issuer: "Ministry of Agriculture",
    region: "Amhara",
    deadline: "Jan 28, 2027",
    status: "Open",
    image: "/hero/coffee.jpg",
  },
  {
    id: "t4",
    title: "Dried chili export contract — 80 MT",
    description: "Supply of sun-dried red chili for export to Middle Eastern buyers.",
    issuer: "Oromia Trade Bureau",
    region: "Oromia",
    deadline: "Feb 5, 2027",
    status: "Open",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "t5",
    title: "Lentil supply agreement — 300 MT",
    description: "Cooperative union tender for red and green lentil supply to WFP.",
    issuer: "SNNPR Cooperative Union",
    region: "SNNPR",
    deadline: "Feb 20, 2027",
    status: "Open",
    image: "/hero/coffee.jpg",
  },
  {
    id: "t6",
    title: "Honey export tender — 50 MT",
    description: "Organic forest honey procurement for European organic market export.",
    issuer: "Benishangul-Gumuz Bureau",
    region: "Benishangul",
    deadline: "Mar 3, 2027",
    status: "Open",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "t7",
    title: "Chickpea supply — 150 MT",
    description: "Desi and kabuli chickpea procurement for humanitarian food programmes.",
    issuer: "Harari Regional Trade Office",
    region: "Harari",
    deadline: "Mar 18, 2027",
    status: "Open",
    image: "/hero/coffee.jpg",
  },
  {
    id: "t8",
    title: "Sorghum grain purchase — 400 MT",
    description: "White sorghum procurement for animal feed and brewing industries.",
    issuer: "Afar Pastoral Development Bureau",
    region: "Afar",
    deadline: "Apr 2, 2027",
    status: "Open",
    image: "/hero/marketplace.jpg",
  },
];

export const events: TradeEvent[] = [
  {
    id: "e1",
    title: "Coffee Export & Trade Forum",
    description:
      "Annual gathering of exporters, buyers and regulators shaping Ethiopia's coffee trade.",
    organiser: "Ethiopian Coffee Exporters Association",
    location: "Addis Ababa",
    date: "Dec 8, 2026",
    status: "Upcoming",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "e2",
    title: "East Africa Agri-Trade Expo",
    description: "Regional expo connecting East African commodity producers with global buyers.",
    organiser: "AU Trade & Industry Division",
    location: "Nairobi, Kenya",
    date: "Jan 14, 2027",
    status: "Upcoming",
    image: "/hero/coffee.jpg",
  },
  {
    id: "e3",
    title: "Specialty Coffee Cupping Championship",
    description: "Competitive cupping event showcasing Ethiopia's finest specialty lots.",
    organiser: "Specialty Coffee Association Ethiopia",
    location: "Jimma",
    date: "Jan 22, 2027",
    status: "Upcoming",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "e4",
    title: "Grain & Oilseed Market Summit",
    description: "Policy and trade summit on grain pricing, storage and export logistics.",
    organiser: "Ethiopian Grain Trade Enterprise",
    location: "Bahir Dar",
    date: "Feb 11, 2027",
    status: "Upcoming",
    image: "/hero/coffee.jpg",
  },
  {
    id: "e5",
    title: "Women in Agri-Business Conference",
    description: "Empowering women-led cooperatives and agri-businesses across Ethiopia.",
    organiser: "USAID Feed the Future",
    location: "Hawassa",
    date: "Feb 25, 2027",
    status: "Upcoming",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "e6",
    title: "Digital Trade & Fintech for Agriculture",
    description:
      "Exploring digital platforms, mobile payments and fintech for smallholder farmers.",
    organiser: "Ankuaru & Partners",
    location: "Addis Ababa",
    date: "Mar 12, 2027",
    status: "Upcoming",
    image: "/hero/coffee.jpg",
  },
  {
    id: "e7",
    title: "Spice & Herb Export Workshop",
    description: "Hands-on workshop on grading, packaging and certifying spices for export.",
    organiser: "Ethiopian Spice Exporters Forum",
    location: "Dire Dawa",
    date: "Mar 28, 2027",
    status: "Upcoming",
    image: "/hero/marketplace.jpg",
  },
  {
    id: "e8",
    title: "Logistics & Cold Chain Forum",
    description:
      "Addressing post-harvest losses through improved cold chain and logistics infrastructure.",
    organiser: "Ethiopian Logistics Association",
    location: "Addis Ababa",
    date: "Apr 10, 2027",
    status: "Upcoming",
    image: "/hero/coffee.jpg",
  },
];
