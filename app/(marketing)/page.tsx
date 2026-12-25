import type { Metadata } from "next";

import { CustomerHomepage } from "@/components/sections/customer-homepage";

export const metadata: Metadata = {
  title: "Famous Bag House — Bag Shop in Dombivli East",
  description:
    "Famous Bag House, Dombivli East: trolley, school, college, laptop and duffle bags from Safari, Skybags, VIP and more. 15+ years, 50,000+ happy customers. Repairing, home delivery within 10 km, bulk orders and custom bags. Open all days 10:00 AM–9:30 PM.",
  keywords: [
    "Famous Bag House",
    "bag shop Dombivli",
    "trolley bag Dombivli East",
    "school bag shop",
    "luggage shop Dombivli",
    "bag repairing",
  ],
  openGraph: {
    title: "Famous Bag House — Bag Shop in Dombivli East",
    description:
      "15+ years and 50,000+ happy customers. Trusted bag brands, repairing, home delivery within 10 km, bulk orders and custom bags. Shop No. 5, Ekta Apartment, Nehru Road, Opp. Ration Office, Dombivli East – 421301.",
    type: "website",
    images: ["/assets/logo.png"],
  },
};

export default function IndexPage() {
  return <CustomerHomepage />;
}
