"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { SidebarNavItem } from "@/types";

import { cn, currencyFormatter } from "@/lib/utils";
import { isSearchableQuery } from "@/lib/universal-search-query";
import {
  universalSearch,
  type UniversalSearchResults,
} from "@/actions/universal-search";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Icons } from "@/components/shared/icons";

/**
 * The dashboard's top search box IS the universal search:
 * clicking it (or Cmd/Ctrl+K) opens a palette that searches
 * invoices, customers, dealers, products and pages in one place.
 */
export function SearchCommand({ links }: { links: SidebarNavItem[] }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<UniversalSearchResults | null>(
    null,
  );
  const [loading, setLoading] = React.useState(false);
  const router = useRouter();
  const requestId = React.useRef(0);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Debounced server search; stale responses are ignored.
  React.useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!isSearchableQuery(trimmed)) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      try {
        const data = await universalSearch(trimmed);
        if (requestId.current === id) setResults(data);
      } catch {
        if (requestId.current === id) setResults(null);
      } finally {
        if (requestId.current === id) setLoading(false);
      }
    }, 275);
    return () => clearTimeout(timer);
  }, [query, open]);

  const runCommand = React.useCallback((command: () => unknown) => {
    setOpen(false);
    setQuery("");
    setResults(null);
    command();
  }, []);

  const trimmed = query.trim();
  const searching = isSearchableQuery(trimmed);
  const hasResults =
    results !== null &&
    (results.invoices.length > 0 ||
      results.customers.length > 0 ||
      results.dealers.length > 0 ||
      results.products.length > 0);

  const pageItems = links.flatMap((section) =>
    section.items
      .filter(
        (item) =>
          !searching ||
          item.title.toLowerCase().includes(trimmed.toLowerCase()),
      )
      .map((item) => ({ section: section.title, item })),
  );

  return (
    <>
      <Button
        variant="outline"
        className={cn(
          "relative h-10 w-full min-w-0 max-w-full justify-start overflow-hidden rounded-md bg-muted/50 text-sm font-normal text-muted-foreground shadow-none sm:pr-12 md:w-80",
        )}
        onClick={() => setOpen(true)}
        aria-label="Search invoices, customers, dealers and products"
      >
        <Icons.search className="mr-2 size-4 shrink-0" />
        <span className="min-w-0 truncate">
          Search invoice, customer, dealer
          <span className="hidden sm:inline">, product</span>...
        </span>
        <kbd className="pointer-events-none absolute right-[0.3rem] top-[0.55rem] hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
        <CommandInput
          placeholder="Invoice no, customer, phone, dealer, code, product..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[70vh] sm:max-h-[420px]">
          {searching && loading && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Searching...
            </div>
          )}

          {searching && !loading && !hasResults && pageItems.length === 0 && (
            <CommandEmpty>
              No results for &ldquo;{trimmed}&rdquo;. Try an invoice number,
              customer name, phone, dealer or code.
            </CommandEmpty>
          )}

          {!searching && (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              Type at least 2 characters — e.g. an invoice number (2056),
              customer name, phone, dealer, purchase code or product.
            </div>
          )}

          {results && results.invoices.length > 0 && (
            <CommandGroup heading="Invoices">
              {results.invoices.map((invoice) => (
                <CommandItem
                  key={`invoice-${invoice.id}`}
                  value={`invoice-${invoice.id}`}
                  className="min-h-11"
                  onSelect={() =>
                    runCommand(() =>
                      router.push(`/dashboard/view-invoice/${invoice.id}`),
                    )
                  }
                >
                  <Icons.receiptIndianRupee className="mr-2 size-5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">
                      Invoice #{invoice.id} · {invoice.customerName} ·{" "}
                      {currencyFormatter.format(invoice.totalAmount)}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {invoice.customerPhone} · {invoice.paymentMode} ·{" "}
                      {new Date(invoice.createdAt).toLocaleDateString("en-IN")}
                      {invoice.matchedItem ? ` · ${invoice.matchedItem}` : ""}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {results && results.customers.length > 0 && (
            <CommandGroup heading="Customers">
              {results.customers.map((customer) => (
                <CommandItem
                  key={`customer-${customer.id}`}
                  value={`customer-${customer.id}`}
                  className="min-h-11"
                  onSelect={() =>
                    runCommand(() =>
                      router.push(
                        `/dashboard/view-customer-data/${customer.id}`,
                      ),
                    )
                  }
                >
                  <Icons.usersRound className="mr-2 size-5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{customer.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {customer.phone}
                      {customer.address ? ` · ${customer.address}` : ""}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {results && results.dealers.length > 0 && (
            <CommandGroup heading="Dealers">
              {results.dealers.map((dealer) => (
                <CommandItem
                  key={`dealer-${dealer.id}`}
                  value={`dealer-${dealer.id}`}
                  className="min-h-11"
                  onSelect={() =>
                    runCommand(() =>
                      router.push(`/dashboard/dealers-management/${dealer.id}`),
                    )
                  }
                >
                  <Icons.package className="mr-2 size-5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{dealer.label}</span>
                    {dealer.contactNumber && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {dealer.contactNumber}
                      </span>
                    )}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {results && results.products.length > 0 && (
            <CommandGroup heading="Products">
              {results.products.map((product) => (
                <CommandItem
                  key={`product-${product.id}`}
                  value={`product-${product.id}`}
                  className="min-h-11"
                  onSelect={() =>
                    runCommand(() => router.push("/dashboard/products-management"))
                  }
                >
                  <Icons.package className="mr-2 size-5 shrink-0" />
                  <span className="truncate">{product.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {pageItems.length > 0 && (
            <CommandGroup heading="Pages">
              {pageItems.map(({ item }) => {
                const Icon = Icons[item.icon || "arrowRight"];
                return (
                  <CommandItem
                    key={item.title}
                    value={`page-${item.title}`}
                    className="min-h-11"
                    onSelect={() => {
                      runCommand(() => router.push(item.href as string));
                    }}
                  >
                    <Icon className="mr-2 size-5 shrink-0" />
                    {item.title}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
