"use client";

import { CommandInput } from "@/components/ui/command";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { debounce } from "lodash";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { createInvoice } from "@/actions/create-invoice";
import { updateInvoice } from "@/actions/update-invoice";
import { Button, buttonVariants } from "@/components/ui/button";
import { useStore } from "@/store/useStore";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandEmpty,
  CommandList,
} from "@/components/ui/command";
import {
  Check,
  ChevronsUpDown,
  Loader2,
  Trash,
  Plus,
  Search,
  User,
  Truck,
  Copy,
  Pencil,
} from "lucide-react";
import { cn, currencyFormatter } from "@/lib/utils";
import type {
  InvoiceDataRequest,
  InvoiceItemRequest,
  InvoiceUpdateRequest,
} from "@/types/invoice";
import { MODES } from "@/components/sales/data";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Icons } from "@/components/shared/icons";
import { Switch } from "@/components/ui/switch";
import { createWhatsAppDraftUrl } from "@/lib/whatsapp";

const formSchema = z.object({
  customerName: z.string().min(2).max(30),
  contact: z
    .string()
    .min(10)
    .max(15)
    .refine(
      (contact) => contact.replace(/\D/g, "").length >= 10,
      "Enter a valid contact number.",
    ),
  address: z.string().min(2),
  mode: z.string().nonempty("Please select a payment mode."),
  warranty: z.string().nonempty("Please select a warranty period."),
});

const warranty = [
  { label: "No warranty", value: "0" },
  { label: "6 months", value: "180" },
  { label: "1 year", value: "365" },
  { label: "18 months", value: "545" },
  { label: "2 years", value: "730" },
  { label: "3 years", value: "1095" },
  { label: "5 years", value: "1825" },
  { label: "7 years", value: "2555" },
];

type InvoiceFormValues = z.infer<typeof formSchema>;

const defaultValues: Partial<InvoiceFormValues> = {
  customerName: "",
  contact: "",
  address: "",
};

type Customer = {
  id: string;
  name: string;
  phone: string;
  address: string;
};

export interface InvoiceFormInvoice {
  id: number;
  createdAt: Date;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  cashierName: string;
  paymentMode: string;
  warrantyPeriod: string;
  deliveryRequired: boolean;
  items: InvoiceItemRequest[];
}

function toLocalDateTime(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function InvoiceForm({ invoice }: { invoice?: InvoiceFormInvoice }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [deliveryRequired, setDeliveryRequired] = useState(false);
  const [createdAt, setCreatedAt] = useState(
    invoice ? toLocalDateTime(invoice.createdAt) : "",
  );
  const [deliveryShare, setDeliveryShare] = useState<{
    invoiceId: number;
    otp: string;
    expiresAt: Date;
    whatsappUrl: string;
  } | null>(null);
  const { items, deleteItem, clearItems, editingIndex, setEditingIndex, clearSignal, setItemModalOpen, requestClearAll } = useStore();

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: "onChange",
  });

  // The item list lives in a global store shared with the product form, so
  // each screen claims it on mount and releases it on unmount. Without
  // this, backing out of Edit Invoice left that invoice's items (and the
  // create form then showed them as if they were a new invoice's items).
  // Ownership is keyed by session, so re-renders with a fresh `invoice`
  // object don't reload (and wipe in-progress edits), while React
  // strict-mode's mount/unmount/remount cycle simply re-claims and reloads.
  const sessionKey = invoice ? `edit:${invoice.id}` : "create";

  useEffect(() => {
    if (useStore.getState().ownerKey !== sessionKey) {
      if (invoice) {
        // Claim first (it resets the preview), then seed form + preview.
        useStore.getState().beginSession(sessionKey, invoice.items);
        form.reset({
          customerName: invoice.customerName,
          contact: invoice.customerPhone,
          address: invoice.customerAddress,
          mode: invoice.paymentMode,
          warranty: invoice.warrantyPeriod,
        });
        setCreatedAt(toLocalDateTime(invoice.createdAt));
        setDeliveryRequired(invoice.deliveryRequired);
        useStore.getState().setPreview({
          invoiceId: invoice.id,
          customerName: invoice.customerName,
          contact: invoice.customerPhone,
          address: invoice.customerAddress,
          mode: invoice.paymentMode,
          warranty: invoice.warrantyPeriod,
          deliveryRequired: invoice.deliveryRequired,
          createdAt: toLocalDateTime(invoice.createdAt),
        });
      } else {
        // Create Invoice always starts clean: no items, blank customer.
        useStore.getState().beginSession(sessionKey, []);
        form.reset({ ...defaultValues, mode: "", warranty: "" });
        setDeliveryRequired(false);
        setDeliveryShare(null);
      }
    }
    return () => {
      useStore.getState().endSession(sessionKey);
    };
    // `invoice` is captured for the session identified by sessionKey;
    // re-running on every new invoice object would wipe in-progress edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey]);

  // "Clear All Fields" (in the product form) also resets the customer
  // details here, not just the item list.
  const clearSignalSeen = useRef(clearSignal);
  useEffect(() => {
    if (clearSignalSeen.current === clearSignal) return;
    clearSignalSeen.current = clearSignal;
    form.reset({ ...defaultValues, mode: "", warranty: "" });
    setDeliveryRequired(false);
    setSearchQuery("");
    setCustomers([]);
  }, [clearSignal, form]);

  // Mirror customer/payment fields into the store so the live invoice
  // preview (right column on desktop, Preview tab on mobile) updates as
  // Metro types. This is display-only; submission still uses form data.
  useEffect(() => {
    const subscription = form.watch((values) => {
      useStore.getState().setPreview({
        customerName: values.customerName ?? "",
        contact: values.contact ?? "",
        address: values.address ?? "",
        mode: values.mode ?? "",
        warranty: values.warranty ?? "",
      });
    });
    return () => subscription.unsubscribe();
  }, [form]);

  useEffect(() => {
    useStore.getState().setPreview({
      deliveryRequired,
      createdAt: invoice ? createdAt : "",
      invoiceId: invoice ? invoice.id : null,
    });
  }, [deliveryRequired, createdAt, invoice]);

  const searchCustomers = useCallback(async (query: string) => {
    if (query.length < 2) {
      setCustomers([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `/api/customers?query=${encodeURIComponent(query)}`,
      );
      const data = await response.json();
      setCustomers(data.customers || []);
    } catch (error) {
      console.error("Error searching customers:", error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleCustomerSelect = (customer: Customer) => {
    form.setValue("customerName", customer.name);
    form.setValue("contact", customer.phone);
    form.setValue("address", customer.address);
    setCustomerSearchOpen(false);
  };

  const handleDelete = (index: number) => {
    try {
      const itemCode = items[index]?.code;
      deleteItem(index);
      toast.success("Item deleted", {
        description: `Item with code ${itemCode} has been deleted from the list.`,
      });
    } catch (error) {
      toast.error("An error occurred", {
        description: "Unable to delete item.",
      });
    }
  };

  const calculateTotal = () =>
    items.reduce((total, item) => total + item.amount, 0);
  const calculateProfit = () =>
    items.reduce((total, item) => total + item.profit, 0);
  const calculateQuantity = () =>
    items.reduce((total, item) => total + item.quantity, 0);

  async function onSubmit(
    data: InvoiceFormValues,
  ) {
    setIsLoading(true);
    useStore.getState().setPreview({ isSubmitting: true });
    try {
      if (invoice) {
        const updateData: InvoiceUpdateRequest = {
          createdAt: new Date(createdAt).toISOString(),
          cashierName: invoice.cashierName,
          totalAmount: calculateTotal(),
          totalProfit: calculateProfit(),
          totalQuantity: calculateQuantity(),
          items,
          customerName: data.customerName,
          customerPhone: data.contact,
          customerAddress: data.address,
          paymentMode: data.mode,
          warrantyPeriod: data.warranty,
        };
        const response = await updateInvoice(invoice.id, updateData);
        if (response.status !== "success") {
          toast.error("Unable to update invoice", {
            description: response.message,
          });
          return;
        }

        toast.success("Invoice updated successfully.");
        clearItems();
        router.push(`/dashboard/view-invoice/${invoice.id}`);
        return;
      }

      const invoiceData: InvoiceDataRequest = {
        cashierName: session?.user?.name || "Sajjad Shaikh",
        totalAmount: calculateTotal(),
        totalProfit: calculateProfit(),
        totalQuantity: calculateQuantity(),
        items,
        customerName: data.customerName,
        customerPhone: data.contact,
        customerAddress: data.address,
        paymentMode: data.mode,
        warrantyPeriod: data.warranty,
        deliveryRequired,
      };
      const response = await createInvoice(invoiceData);
      if (response.status === "success") {
        if (response.deliveryOtp && response.deliveryOtpExpiresAt) {
          const itemSummary = items
            .map((item) => `${item.quantity} x ${item.productCategory}`)
            .join("\n");
          const whatsappMessage = [
            `Hello ${data.customerName}, thank you for shopping with Famous Bag House.`,
            `Invoice #${response.id}`,
            `Total: ${currencyFormatter.format(invoiceData.totalAmount)}`,
            `Items:\n${itemSummary}`,
            `Your 6-digit delivery code is ${response.deliveryOtp}.`,
            `This code expires ${new Date(response.deliveryOtpExpiresAt).toLocaleDateString()}. Please share it with the delivery person when your order arrives.`,
          ].join("\n\n");

          setDeliveryShare({
            invoiceId: response.id,
            otp: response.deliveryOtp,
            expiresAt: new Date(response.deliveryOtpExpiresAt),
            whatsappUrl: createWhatsAppDraftUrl(
              data.contact,
              whatsappMessage,
            ),
          });
        } else {
          setDeliveryShare(null);
        }
        toast.success("Success", {
          description: "Invoice created successfully.",
          action: {
            label: "View",
            onClick: () =>
              router.push(`/dashboard/view-invoice/${response.id}`),
          },
        });
        form.reset();
        clearItems();
        setDeliveryRequired(false);
      } else {
        toast.error("An error occurred", {
          description: Array.isArray(response?.message)
            ? response?.message.map((issue) => issue.message).join(", ")
            : response?.message,
        });
      }
    } catch (error) {
      toast.error("An error occurred", {
        description: "Unable to process.",
      });
    } finally {
      setIsLoading(false);
      useStore.getState().setPreview({ isSubmitting: false });
    }
  }

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      searchCustomers(value);
    }, 300),
    [],
  );

  return (
    <Form {...form}>
      <div className="mx-auto">
        {deliveryShare && (
          <div className="overflow-hidden border rounded-lg shadow-sm mb-4">
            <div className="flex flex-col gap-2 p-4">
              <div className="mb-1 flex items-center gap-2">
                <Truck className="size-4 sm:size-5" />
                <h2 className="font-semibold text-sm sm:text-lg">
                  Delivery enabled for invoice #{deliveryShare.invoiceId}
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Customer code:{" "}
                <span className="font-mono font-semibold tracking-widest text-foreground">
                  {deliveryShare.otp}
                </span>
                {" · "}Expires{" "}
                {deliveryShare.expiresAt.toLocaleDateString()}.
              </p>
            </div>
            <div className="w-full flex justify-between gap-2 p-4">
              <a
                className={buttonVariants({
                  className: "w-full",
                })}
                href={deliveryShare.whatsappUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Truck className="mr-2 size-5" />
                Share
              </a>
              <Button
                type="button"
                variant="outline"
                className="flex items-center gap-2 w-full"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(deliveryShare.otp);
                    toast.success("Delivery code copied");
                  } catch (error) {
                    console.error("Unable to copy delivery code:", error);
                    toast.error("Unable to copy delivery code");
                  }
                }}
              >
                <Copy className="mr-2 size-5" />
                Copy
              </Button>
            </div>
          </div>
        )}
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Header</h2>
          <Popover
            open={customerSearchOpen}
            onOpenChange={setCustomerSearchOpen}
          >
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="min-h-11 gap-2">
                <Search className="size-4" />
                <span className="hidden sm:inline">Find Customer</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0" align="end">
              {/* <div className="p-4">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Search by name or phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <Button size="sm" onClick={() => searchCustomers(searchQuery)} disabled={searchQuery.length < 2}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
                {searchQuery.length > 0 && searchQuery.length < 2 && (
                  <p className="mt-2 text-xs text-muted-foreground">Enter at least 2 characters to search</p>
                )}
              </div> */}
              <div className="border-b p-2">
                <Input
                  placeholder="Search by name or phone..."
                  value={searchQuery}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSearchQuery(value);
                    searchCustomers(value);
                  }}
                />
              </div>
              <Command>
                {/* <CommandInput
                  placeholder="Search by name or phone..."
                  value={searchQuery}
                  onValueChange={(value) => {
                    setSearchQuery(value);
                    debouncedSearch(value);
                  }}
                /> */}
                <CommandList>
                  {isSearching ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="size-4 animate-spin" />
                    </div>
                  ) : (
                    <>
                      <CommandEmpty>No customers found</CommandEmpty>
                      <CommandGroup>
                        {customers.map((customer) => (
                          <CommandItem
                            key={customer.id}
                            onSelect={() => handleCustomerSelect(customer)}
                            className="flex flex-col items-start"
                          >
                            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                              <Avatar>
                                <AvatarImage
                                  alt="Picture"
                                  src="/avatar/user1.png"
                                  referrerPolicy="no-referrer"
                                />

                                <AvatarFallback className="bg-primary text-primary-foreground">
                                  <span className="sr-only">
                                    {customer.name}
                                  </span>
                                  <Icons.user className="size-4" />
                                </AvatarFallback>
                              </Avatar>
                              <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">
                                  {customer.name}
                                </span>
                                <span className="truncate text-xs">
                                  {customer.phone}
                                </span>
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Search and select an existing customer, or enter the details
          manually below.
        </p>

        <form id="invoice-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              control={form.control}
              name="customerName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer name<span className="text-destructive" aria-hidden="true"> *</span></FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Rahul Sharma" {...field} />
                  </FormControl>
                  <FormDescription>
                    Enter customer name for billing
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact number<span className="text-destructive" aria-hidden="true"> *</span></FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 98765 43210" inputMode="tel" {...field} />
                  </FormControl>
                  <FormDescription>
                    Enter contact number for billing
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Customer address<span className="text-destructive" aria-hidden="true"> *</span></FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 12, MG Road, Mumbai" {...field} />
                  </FormControl>
                  <FormDescription>
                    Customer address for billing
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              control={form.control}
              name="mode"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Payment mode<span className="text-destructive" aria-hidden="true"> *</span></FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "min-h-11 w-full justify-between",
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value
                            ? MODES.find((mode) => mode.value === field.value)
                              ?.label
                            : "Select mode"}
                          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search mode..." />
                        <CommandList>
                          <CommandEmpty>No mode found.</CommandEmpty>
                          <CommandGroup>
                            {MODES.map((mode) => (
                              <CommandItem
                                value={mode.value}
                                key={mode.value}
                                onSelect={(value) =>
                                  form.setValue("mode", value)
                                }
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    mode.value === field.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {mode.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    Payment mode for this invoice
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="warranty"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Warranty period<span className="text-destructive" aria-hidden="true"> *</span></FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "min-h-11 w-full justify-between",
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value
                            ? warranty.find(
                              (warranty) => warranty.value === field.value,
                            )?.label
                            : "Select warranty"}
                          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search warranty period..." />
                        <CommandList>
                          <CommandEmpty>No warranty period found.</CommandEmpty>
                          <CommandGroup>
                            {warranty.map((warranty) => (
                              <CommandItem
                                value={warranty.value}
                                key={warranty.value}
                                onSelect={(value) =>
                                  form.setValue("warranty", value)
                                }
                              >
                                <Check
                                  className={cn(
                                    "mr-2 size-4",
                                    warranty.value === field.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {warranty.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    Warranty period for this invoice
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {invoice && (
            <div className="space-y-2">
              <label
                htmlFor="invoice-created-at"
                className="text-sm font-medium leading-none"
              >
                Invoice date and time<span className="text-destructive" aria-hidden="true"> *</span>
              </label>
              <Input
                id="invoice-created-at"
                type="datetime-local"
                value={createdAt}
                onChange={(event) => setCreatedAt(event.target.value)}
                required
              />
            </div>
          )}
          {!invoice && (
            <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
              <div className="space-y-1">
                <FormLabel
                  htmlFor="delivery-required"
                  className="flex items-center gap-2"
                >
                  <Truck className="size-4" />
                  Delivery required
                </FormLabel>
                <p className="text-sm text-muted-foreground">
                  Turn on to create a one-time 6-digit code.
                </p>
              </div>
              <Switch
                id="delivery-required"
                checked={deliveryRequired}
                onCheckedChange={setDeliveryRequired}
                aria-label="Delivery required"
              />
            </div>
          )}
          <div className="pt-2">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold">Item</h2>
            <Badge variant="outline" className="text-xs">
              {items.length} {items.length === 1 ? "item" : "items"}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 text-destructive hover:text-destructive"
                onClick={requestClearAll}
              >
                <Trash className="mr-1 size-4" />
                Clear all
              </Button>
            )}
            <Button
              type="button"
              id="add-item-button"
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setEditingIndex(null);
                setItemModalOpen(true);
              }}
            >
              <Plus className="mr-1 size-4" />
              Add Item
            </Button>
          </div>
        </div>
        <div className="overflow-hidden border rounded-lg shadow-sm">
          <ScrollArea className="max-h-[300px]">
            <div className="flex flex-col gap-2 p-2">
              {items.map((item, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex items-start gap-3 rounded-md bg-muted/50 p-3 hover:bg-muted/80",
                    editingIndex === index &&
                      "outline outline-2 outline-primary/60",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium leading-snug">
                      {item.productCategory}
                      {item.note && (
                        <span className="text-muted-foreground">
                          {" "}
                          ({item.note})
                        </span>
                      )}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-x-1.5 text-sm text-muted-foreground">
                      <span className="whitespace-nowrap tabular-nums">
                        {item.quantity} × ₹
                        {item.price.toLocaleString("en-IN")}
                      </span>
                      {item.code && (
                        <span className="break-all">· Code {item.code}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <p className="whitespace-nowrap font-bold tabular-nums">
                      {currencyFormatter.format(item.amount)}
                    </p>
                    <div className="-mr-2 flex">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-10 rounded-full"
                        aria-label={`Edit item ${index + 1}: ${item.productCategory}`}
                        title="Edit item"
                        onClick={() => {
                          setEditingIndex(index);
                          setItemModalOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-10 rounded-full hover:bg-destructive hover:text-destructive-foreground"
                        aria-label={`Remove item ${index + 1}: ${item.productCategory}`}
                        title="Remove item"
                        onClick={() => handleDelete(index)}
                      >
                        <Trash className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="flex h-40 flex-col items-center justify-center">
                  <p className="text-md font-medium text-muted-foreground">
                    No items added
                  </p>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Add your first item to create the invoice
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => {
                      setEditingIndex(null);
                      setItemModalOpen(true);
                    }}
                  >
                    <Plus className="mr-1 size-4" />
                    Add Item
                  </Button>
                </div>
              )}
            </div>
          </ScrollArea>
          <div className="flex h-16 flex-row items-center justify-between bg-primary p-4">
            <p className="text-md font-bold text-primary-foreground">Total</p>
            <p className="whitespace-nowrap text-xl font-bold tabular-nums text-primary-foreground">
              {currencyFormatter.format(calculateTotal())}
            </p>
          </div>
        </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Fields marked <span className="text-destructive">*</span> are required.
          </p>
          {editingIndex !== null && (
            <p className="text-sm font-medium text-primary">
              You are editing item {editingIndex + 1}. Save or cancel the
              edit before creating the invoice.
            </p>
          )}
          {/* On mobile the sticky bottom bar in InvoiceWorkspace submits
              this form (form="invoice-form"); keep this button for lg+. */}
          <div className="hidden items-center justify-between gap-3 lg:flex">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => router.push("/dashboard/invoices")}
          >
            Cancel
          </Button>
          <Button
            className="min-h-11 min-w-52"
            type="submit"
            disabled={
              isLoading ||
              items.length === 0 ||
              editingIndex !== null ||
              (!!invoice && !createdAt)
            }
          >
            {isLoading ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Plus className="mr-2 size-4" />
            )}
            {invoice ? "Save Invoice" : "Create Invoice"}
          </Button>
          </div>
        </form>
      </div>
      </div>
    </Form>
  );
}
