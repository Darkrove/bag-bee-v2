import Image from "next/image";
import Link from "next/link";
import { MessageCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icons } from "@/components/shared/icons";
import { HERO_BAGS_IMAGE } from "@/lib/hero-bags-image";
import { ShopGlobe } from "@/components/sections/shop-globe";

const DIRECTIONS_URL = "https://maps.app.goo.gl/336t728hoxzLVNNG8";
const WHATSAPP_URL = "https://wa.me/919867081170";
const CALL_URL = "tel:+919867081170";

const stats = [
  { value: "15+", label: "Years of serving customers" },
  { value: "50,000+", label: "Happy customers" },
  { value: "13+", label: "Brands in store" },
];

const featuredServices = [
  {
    title: "Repairing",
    emoji: "🔧",
    description:
      "Zip, stitching, handle and wheel repairs to give your favourite bag a second life.",
  },
  {
    title: "Home Delivery",
    emoji: "🚚",
    description: "Home delivery available within a 10 km range of the shop.",
  },
  {
    title: "Bulk Orders",
    emoji: "📦",
    description:
      "Bulk orders for schools, offices, events and gifting — ask us for a quote.",
  },
  {
    title: "Custom Bags for Equipment",
    emoji: "✂️",
    description:
      "Custom-made protective bags sized for your equipment and instruments.",
  },
];

const categories = [
  { emoji: "🧳", title: "Trolley Bags" },
  { emoji: "🎒", title: "School & College Bags" },
  { emoji: "💼", title: "Laptop & Office Bags" },
  { emoji: "🏋️", title: "Duffle & Gym Bags" },
  { emoji: "👜", title: "Handbags & Wallets" },
  { emoji: "✨", title: "Backpacks & More" },
];

const trustedBrands = ["Safari", "Skybags", "FB", "VIP", "Arctic Fox", "Feel"];

const alsoAvailable = [
  "Chibao",
  "Polo Fashion",
  "Polo Club",
  "Swisstone",
  "Legon",
  "Qobans",
  "Rhythm",
];

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <Badge variant="secondary" className="mb-3">
        {eyebrow}
      </Badge>
      <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 text-balance text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

export function CustomerHomepage() {
  return (
    <>
      {/* Hero */}
      <section className="container max-w-6xl px-4 pb-14 pt-10 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="min-w-0">
            <Badge variant="outline" className="uppercase tracking-wider">
              <span
                className="mr-2 size-2 rounded-full bg-primary"
                aria-hidden
              />
              Your neighbourhood bag store
            </Badge>
            <h1 className="mt-5 text-balance text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              Every journey begins with the{" "}
              <span className="text-accent-foreground">right bag.</span>
            </h1>
            <p className="mt-4 max-w-xl text-balance text-base text-muted-foreground sm:text-lg">
              Trolley bags, school &amp; college bags, laptop bags, duffles,
              handbags and wallets — quality brands, honest prices and friendly
              service, all under one roof at Famous Bag House.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="#visit-us"
                className={cn(
                  buttonVariants({ size: "lg", rounded: "xl" }),
                  "min-h-11 w-full sm:w-auto",
                )}
              >
                📍 Visit Our Shop
              </Link>
              <Link
                href="#services"
                className={cn(
                  buttonVariants({
                    size: "lg",
                    rounded: "xl",
                    variant: "outline",
                  }),
                  "min-h-11 w-full sm:w-auto",
                )}
              >
                🧳 Explore Services
              </Link>
            </div>
            <dl className="mt-9 grid grid-cols-3 gap-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-xl border bg-card px-3 py-4 text-card-foreground"
                >
                  <dd className="text-xl font-black text-primary sm:text-2xl">
                    {stat.value}
                  </dd>
                  <dt className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm">
            <Image
              src={HERO_BAGS_IMAGE}
              alt="Purple trolley bag, duffle, backpack, handbag and wallet at Famous Bag House"
              width={1280}
              height={720}
              priority
              unoptimized
              className="aspect-[4/3] w-full object-cover sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[28rem]"
            />
            <div className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-lg border bg-background/90 px-3 py-2 text-xs font-medium shadow-sm backdrop-blur sm:text-sm">
              <p>🔧 Repairing · 📦 Bulk orders · ✂️ Custom bags</p>
              <p className="mt-0.5 text-accent-foreground">
                🚚 Home delivery within 10 km
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-20 border-t bg-muted/40">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <SectionHeading eyebrow="🏠 About" title="About the Shop" />
          <div className="mx-auto mt-8 max-w-3xl space-y-4 text-center text-muted-foreground">
            <p>
              For over <strong className="text-foreground">15 years</strong>,
              Famous Bag House has been Dombivli&apos;s neighbourhood bag shop —
              serving more than{" "}
              <strong className="text-foreground">50,000 customers</strong> with
              school bags for first days, trolley bags for big journeys, and
              everything in between.
            </p>
            <p>
              We stock trusted brands alongside value-for-money local labels,
              repair the bags you already love, deliver within 10 km, and
              custom-make bags for your equipment. Walk in — we&apos;ll help you
              find the right bag.
            </p>
          </div>
        </div>
      </section>

      {/* Location */}
      <section id="location" className="scroll-mt-20 border-t">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">
              {"// Find us"}
            </p>
            <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              🌍 Zoom in to Famous Bag House
            </h2>
            <p className="mt-3 text-balance text-muted-foreground">
              Watch the globe spin and zoom right down to our shop — open all
              days, 10:00 AM to 9:30 PM. Tap Get Directions to open our exact
              location in Google Maps.
            </p>
          </div>
          <div className="mt-10 grid items-stretch gap-6 md:grid-cols-[1.4fr_1fr]">
            <ShopGlobe />
            <Card className="flex h-full min-w-0 flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icons.logo className="size-6 shrink-0" aria-hidden />
                  Visit the shop
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-5">
                <div className="flex items-start gap-3">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-lg"
                    aria-hidden
                  >
                    📍
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Address
                    </p>
                    <p className="mt-1 text-sm leading-relaxed">
                      Shop No. 5, Ekta Apartment,
                      <br />
                      Nehru Road, Opp. Ration Office,
                      <br />
                      Dombivli East – 421301
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-lg"
                    aria-hidden
                  >
                    🕙
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Shop timings
                    </p>
                    <p className="mt-1 text-sm leading-relaxed">
                      Open all days
                      <br />
                      10:00 AM – 9:30 PM
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-lg"
                    aria-hidden
                  >
                    📞
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Call / WhatsApp
                    </p>
                    <p className="mt-1 text-sm">+91 98670 81170</p>
                  </div>
                </div>
                <div className="mt-auto space-y-3 pt-2">
                  <a
                    href={DIRECTIONS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "min-h-12 w-full",
                    )}
                  >
                    🧭 Get Directions
                  </a>
                  <div className="grid grid-cols-2 gap-3">
                    <a
                      href={CALL_URL}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "min-h-11 w-full",
                      )}
                    >
                      📞 Call
                    </a>
                    <a
                      href={WHATSAPP_URL}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        buttonVariants({ variant: "secondary", size: "lg" }),
                        "min-h-11 w-full",
                      )}
                    >
                      💬 WhatsApp
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="scroll-mt-20 border-t bg-muted/40">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <SectionHeading
            eyebrow="🛠️ Services"
            title="What We Do"
            description="More than a bag shop — services that keep you moving."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((service) => (
              <Card key={service.title} className="h-full min-w-0">
                <CardHeader>
                  <span className="mb-2 block text-3xl" aria-hidden>
                    {service.emoji}
                  </span>
                  <CardTitle className="text-lg">{service.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {service.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {categories.map((category) => (
              <Card key={category.title} className="h-full min-w-0">
                <CardContent className="flex flex-col items-center gap-2 pt-6 text-center">
                  <span className="text-3xl" aria-hidden>
                    {category.emoji}
                  </span>
                  <p className="text-sm font-medium leading-snug">
                    {category.title}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Brands */}
      <section id="brands" className="scroll-mt-20 border-t">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <SectionHeading
            eyebrow="🏷️ Brands"
            title="Brands We Stock"
            description="Trusted names, plus local favourites for every budget."
          />
          <h3 className="mt-10 text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Trusted Brands
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {trustedBrands.map((brand) => (
              <Card key={brand} className="h-full min-w-0">
                <CardContent className="flex min-h-20 items-center justify-center pt-6 text-center">
                  <p className="truncate text-lg font-bold tracking-tight sm:text-xl">
                    {brand}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
          <h3 className="mt-10 text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Also Available
          </h3>
          <ul className="mx-auto mt-4 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {alsoAvailable.map((brand) => (
              <li key={brand}>
                <Badge variant="secondary" className="min-h-9 px-4 text-sm">
                  {brand}
                </Badge>
              </li>
            ))}
            <li>
              <Badge variant="outline" className="min-h-9 px-4 text-sm">
                + many more in store
              </Badge>
            </li>
          </ul>
        </div>
      </section>

      {/* Staff */}
      <section id="staff" className="scroll-mt-20 border-t bg-muted/40">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <SectionHeading
            eyebrow="👋 Staff"
            title="Meet Our Staff"
            description="The people who will help you pick the right bag."
          />
          <div className="mx-auto mt-10 grid max-w-2xl items-stretch gap-4 sm:grid-cols-2">
            <Card className="h-full min-w-0">
              <CardContent className="flex h-full flex-col items-center gap-3 pt-6 text-center">
                <span
                  className="flex size-16 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground"
                  aria-hidden
                >
                  FA
                </span>
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">
                    Faizan Ansari
                  </p>
                  <p className="text-sm text-muted-foreground">🙋 Salesman</p>
                </div>
              </CardContent>
            </Card>
            <Card className="h-full min-w-0">
              <CardContent className="flex h-full flex-col items-center justify-center gap-3 pt-6 text-center">
                <MessageCircle className="size-8 text-primary" aria-hidden />
                <p className="text-sm text-muted-foreground">
                  Questions about a bag, a repair or a bulk order? Message us on
                  WhatsApp and we&apos;ll help.
                </p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    "min-h-11",
                  )}
                >
                  💬 Chat on WhatsApp
                </a>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
