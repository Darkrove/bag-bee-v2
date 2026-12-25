import * as React from "react";
import Link from "next/link";
import { Clock, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { Icons } from "@/components/shared/icons";

const quickLinks = [
  { title: "About", href: "/#about" },
  { title: "Services", href: "/#services" },
  { title: "Brands", href: "/#brands" },
  { title: "Staff", href: "/#staff" },
  { title: "Location", href: "/#location" },
];

export function SiteFooter({ className }: React.HTMLAttributes<HTMLElement>) {
  return (
    <footer id="visit-us" className={cn("scroll-mt-20 border-t", className)}>
      <div className="container grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-3">
        <div className="min-w-0">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2"
            aria-label="Famous Bag House — home"
          >
            <Icons.logo className="size-8 shrink-0" aria-hidden />
            <span className="truncate text-lg font-bold">
              Famous Bag House
            </span>
          </Link>
          <p className="mt-4 text-sm text-muted-foreground">
            15+ years of serving Dombivli, with 50,000+ happy customers.
          </p>
          <div className="mt-4">
            <ModeToggle />
          </div>
        </div>

        <nav aria-label="Quick links" className="min-w-0">
          <h2 className="text-sm font-semibold uppercase tracking-wider">
            Explore
          </h2>
          <ul className="mt-3">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex min-h-10 items-center text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  {link.title}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/login"
                className="flex min-h-10 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                Staff Login
              </Link>
            </li>
          </ul>
        </nav>

        <div className="min-w-0">
          <h2 className="text-sm font-semibold uppercase tracking-wider">
            Visit Us
          </h2>
          <p className="mt-4 flex items-start gap-3 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0">
              Shop No. 5, Ekta Apartment, Nehru Road, Opp. Ration Office,
              Dombivli East – 421301
            </span>
          </p>
          <p className="mt-3 flex items-start gap-3 text-sm text-muted-foreground">
            <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0">
              Open all days · 10:00 AM – 9:30 PM
            </span>
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="https://maps.app.goo.gl/336t728hoxzLVNNG8"
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ size: "sm" }), "min-h-11")}
            >
              <Navigation className="mr-2 size-4" aria-hidden />
              Get Directions
            </a>
            <a
              href="https://wa.me/919867081170"
              target="_blank"
              rel="noreferrer"
              className={cn(
                buttonVariants({ size: "sm", variant: "secondary" }),
                "min-h-11",
              )}
            >
              <MessageCircle className="mr-2 size-4" aria-hidden />
              WhatsApp
            </a>
            <a
              href="tel:+919867081170"
              className={cn(
                buttonVariants({ size: "sm", variant: "outline" }),
                "min-h-11",
              )}
            >
              <Phone className="mr-2 size-4" aria-hidden />
              98670 81170
            </a>
          </div>
        </div>
      </div>

      <div className="border-t py-4">
        <div className="container max-w-6xl px-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Famous Bag House. All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
