import Image from "next/image";
import Link from "next/link";
import {
  Backpack,
  Briefcase,
  Clock,
  Dumbbell,
  GraduationCap,
  Wallet,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  Settings,
  ShoppingBag,
  Truck,
  Wrench,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Icons } from "@/components/shared/icons";
import { ShopGlobe } from "@/components/sections/shop-globe";

const ADDRESS =
  "Shop No. 5, Ekta Apartment, Nehru Road, Opp. Ration Office, Dombivli East – 421301";
const TIMINGS = "Open all days · 10:00 AM – 9:30 PM";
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
    icon: Wrench,
    title: "Repairing",
    description:
      "Zip, stitching, handle and wheel repairs to give your favourite bag a second life.",
  },
  {
    icon: Truck,
    title: "Home Delivery",
    description: "Home delivery available within a 10 km range of the shop.",
  },
  {
    icon: Package,
    title: "Bulk Orders",
    description:
      "Bulk orders for schools, offices, events and gifting — ask us for a quote.",
  },
  {
    icon: Settings,
    title: "Custom Bags for Equipment",
    description:
      "Custom-made protective bags sized for your equipment and instruments.",
  },
];

const categories = [
  { icon: ShoppingBag, title: "Trolley Bags" },
  { icon: GraduationCap, title: "School & College Bags" },
  { icon: Briefcase, title: "Laptop & Office Bags" },
  { icon: Dumbbell, title: "Duffle & Gym Bags" },
  { icon: Wallet, title: "Handbags & Wallets" },
  { icon: Backpack, title: "Backpacks & More" },
];

const trustedBrands = [
  "Safari",
  "Skybags",
  "FB",
  "VIP",
  "Arctic Fox",
  "Feel",
];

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
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <Image
            src="/assets/logo.png"
            alt="Famous Bag House logo"
            width={88}
            height={88}
            priority
            className="rounded-2xl"
          />
          <Badge variant="outline" className="mt-6">
            Dombivli East · Since 15+ years
          </Badge>
          <h1 className="mt-4 text-balance text-4xl font-black leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Famous Bag House
          </h1>
          <p className="mt-4 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            Trolley bags, school bags, laptop bags and more from brands you
            trust — with repairing, home delivery and honest advice, right
            here in Dombivli.
          </p>
          <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="#visit-us"
              className={cn(
                buttonVariants({ size: "lg", rounded: "xl" }),
                "min-h-11 w-full sm:w-auto",
              )}
            >
              <MapPin className="mr-2 size-4" aria-hidden />
              Visit Our Shop
            </Link>
            <Link
              href="#services"
              className={cn(
                buttonVariants({ size: "lg", rounded: "xl", variant: "outline" }),
                "min-h-11 w-full sm:w-auto",
              )}
            >
              Explore Services
            </Link>
          </div>
          <dl className="mt-10 grid w-full grid-cols-3 gap-3 sm:gap-6">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="min-w-0 rounded-xl border bg-card px-2 py-4 text-card-foreground sm:px-4"
              >
                <dt className="order-2 mt-1 block text-[11px] leading-snug text-muted-foreground sm:text-sm">
                  {stat.label}
                </dt>
                <dd className="text-xl font-black text-primary sm:text-3xl">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-20 border-t bg-muted/40">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <SectionHeading eyebrow="About" title="About the Shop" />
          <div className="mx-auto mt-8 max-w-3xl space-y-4 text-center text-muted-foreground">
            <p>
              For over <strong className="text-foreground">15 years</strong>,
              Famous Bag House has been Dombivli&apos;s neighbourhood bag
              shop — serving more than{" "}
              <strong className="text-foreground">50,000 customers</strong>{" "}
              with school bags for first days, trolley bags for big journeys,
              and everything in between.
            </p>
            <p>
              We stock trusted brands alongside value-for-money local labels,
              repair the bags you already love, deliver within 10 km, and
              custom-make bags for your equipment. Walk in — we&apos;ll help
              you find the right bag.
            </p>
          </div>
        </div>
      </section>

      {/* Location */}
      <section id="location" className="scroll-mt-20 border-t">
        <div className="container max-w-6xl px-4 py-14 sm:py-20">
          <SectionHeading
            eyebrow="Location"
            title="Find Us on the Globe"
            description="Watch the globe zoom right to our shop in Dombivli East."
          />
          <div className="mt-10 grid items-start gap-8 md:grid-cols-2">
            <ShopGlobe />
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icons.logo className="size-6 shrink-0" aria-hidden />
                  Famous Bag House
                </CardTitle>
                <CardDescription>{TIMINGS}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="flex items-start gap-3 text-sm">
                  <MapPin
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="min-w-0">{ADDRESS}</span>
                </p>
                <p className="flex items-start gap-3 text-sm">
                  <Clock
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="min-w-0">{TIMINGS}</span>
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <a
                    href={DIRECTIONS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(buttonVariants(), "min-h-11")}
                  >
                    <Navigation className="mr-2 size-4" aria-hidden />
                    Directions
                  </a>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ variant: "secondary" }),
                      "min-h-11",
                    )}
                  >
                    <MessageCircle className="mr-2 size-4" aria-hidden />
                    WhatsApp
                  </a>
                  <a
                    href={CALL_URL}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "min-h-11",
                    )}
                  >
                    <Phone className="mr-2 size-4" aria-hidden />
                    Call Us
                  </a>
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
            eyebrow="Services"
            title="What We Do"
            description="More than a bag shop — services that keep you moving."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((service) => (
              <Card key={service.title} className="min-w-0">
                <CardHeader>
                  <service.icon
                    className="mb-2 size-8 text-primary"
                    aria-hidden
                  />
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
              <Card key={category.title} className="min-w-0">
                <CardContent className="flex flex-col items-center gap-2 pt-6 text-center">
                  <category.icon
                    className="size-7 text-primary"
                    aria-hidden
                  />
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
            eyebrow="Brands"
            title="Brands We Stock"
            description="Trusted names, plus local favourites for every budget."
          />
          <h3 className="mt-10 text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Trusted Brands
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {trustedBrands.map((brand) => (
              <Card key={brand} className="min-w-0">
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
            eyebrow="Staff"
            title="Meet Our Staff"
            description="The people who will help you pick the right bag."
          />
          <div className="mx-auto mt-10 grid max-w-2xl gap-4 sm:grid-cols-2">
            <Card className="min-w-0">
              <CardContent className="flex flex-col items-center gap-3 pt-6 text-center">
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
                  <p className="text-sm text-muted-foreground">Salesman</p>
                </div>
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardContent className="flex h-full flex-col items-center justify-center gap-3 pt-6 text-center">
                <MessageCircle className="size-8 text-primary" aria-hidden />
                <p className="text-sm text-muted-foreground">
                  Questions about a bag, a repair or a bulk order? Message us
                  on WhatsApp and we&apos;ll help.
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
                  Chat on WhatsApp
                </a>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
