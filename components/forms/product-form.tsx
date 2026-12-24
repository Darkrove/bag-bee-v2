"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import * as z from "zod";
import { Check, ChevronsUpDown, Loader2, Pencil, Plus, Trash, X } from "lucide-react";

import { useStore } from "@/store/useStore";
import { cn, calculateProfit } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { fetchProducts } from "@/actions/manage-products";
import { fetchDealers } from "@/actions/manage-dealers";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const formSchema = z.object({
  product: z.string().refine((value) => value.length > 0, {
    message: "Please select a product to continue.",
    path: ["product"],
  }),
  note: z.string().optional(),
  quantity: z
    .number({ invalid_type_error: "Quantity is required." })
    .min(1, "Quantity must be at least 1."),
  price: z
    .number({ invalid_type_error: "Price is required." })
    .min(1, "Price must be at least 1."),
  code: z.string().min(2, "Code must be at least 2 characters."),
  dealerCode: z.string().refine((value) => value.length > 0, {
    message: "Please select a dealer code.",
    path: ["dealerCode"],
  }),
});

export type ItemFormValues = z.infer<typeof formSchema>;

// Every field is listed so form.reset() clears the whole item form.
// (Resetting with only { quantity: 1 } left price/code/note showing the
// previous item's values, which could silently carry into the next item.)
const emptyItemValues: ItemFormValues = {
  product: "",
  dealerCode: "",
  quantity: 1,
  price: undefined as unknown as number,
  code: "",
  note: "",
};

function RequiredMark() {
  return (
    <span className="text-destructive" aria-hidden="true">
      {" *"}
    </span>
  );
}

interface SelectItem {
  label: string;
  value: string;
}

export function ProductForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState<SelectItem[]>([]);
  const [dealers, setDealers] = useState<SelectItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const items = useStore((state) => state.items);
  const addItem = useStore((state) => state.addItem);
  const updateItem = useStore((state) => state.updateItem);
  const requestClearAll = useStore((state) => state.requestClearAll);
  const editingIndex = useStore((state) => state.editingIndex);
  const setEditingIndex = useStore((state) => state.setEditingIndex);
  const formTopRef = useRef<HTMLDivElement>(null);
  const loadedEditingIndex = useRef<number | null>(null);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: emptyItemValues,
  });

  // Load the item being edited back into the form.
  useEffect(() => {
    if (editingIndex === null) {
      // Edit ended (saved, cancelled, or the item was removed): clear the
      // form so a deleted/edited item's values can't be re-added by mistake.
      if (loadedEditingIndex.current !== null) {
        loadedEditingIndex.current = null;
        form.reset(emptyItemValues);
      }
      return;
    }
    if (isLoadingData || loadedEditingIndex.current === editingIndex) return;
    const item = items[editingIndex];
    if (!item) return;
    loadedEditingIndex.current = editingIndex;
    // Dealer is stored upper-cased; match the dropdown value case-insensitively
    // so the select shows the dealer name again.
    const dealerValue =
      dealers.find(
        (dealer) =>
          dealer.value.toUpperCase() === item.dealerCode.toUpperCase(),
      )?.value ?? item.dealerCode;
    form.reset({
      product: item.productCategory,
      dealerCode: dealerValue,
      quantity: item.quantity,
      price: item.price,
      code: item.code,
      note: item.note ?? "",
    });
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editingIndex, isLoadingData, items, dealers, form]);

  function cancelEditing() {
    setEditingIndex(null);
    form.reset(emptyItemValues);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoadingData(true);
    try {
      const [productsResult, dealersResult] = await Promise.all([
        fetchProducts(),
        fetchDealers(),
      ]);

      if (productsResult.data) {
        setProducts(
          productsResult.data.map((p: any) => ({
            label: p.label,
            value: p.value,
          }))
        );
      }

      if (dealersResult.data) {
        setDealers(
          dealersResult.data.map((d: any) => ({
            label: d.label,
            value: d.value,
          }))
        );
      }
    } catch (error) {
      toast.error("Failed to load products and dealers");
    } finally {
      setIsLoadingData(false);
    }
  }

  async function onSubmit(data: ItemFormValues) {
    setIsLoading(true);
    try {
      const profit = calculateProfit(data.code, data.price, data.quantity);
      const amount = data.price * data.quantity;
      const note = data?.note?.replace(/\s/g, "").toUpperCase() || undefined;
      const invoiceData = {
        code: data.code.toUpperCase(),
        productCategory: data.product,
        quantity: data.quantity,
        price: data.price,
        amount: amount,
        profit: profit,
        note: note,
        dealerCode: data.dealerCode.toUpperCase(),
      };
      if (editingIndex !== null) {
        updateItem(editingIndex, invoiceData);
        toast.success("Success", {
          description: "Item updated successfully.",
        });
      } else {
        addItem(invoiceData);
        toast.success("Success", {
          description: "Item added successfully.",
        });
      }
      // Clear every item field so nothing carries into the next item.
      form.reset(emptyItemValues);
    } catch (error) {
      toast.error("An error occurred.", {
        description: "Unable to process.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoadingData) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Form {...form}>
      <div ref={formTopRef} />
      {editingIndex !== null && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Pencil className="size-4" />
            Editing item {editingIndex + 1} — change the fields, then save.
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={cancelEditing}>
            <X className="mr-1 size-4" />
            Cancel
          </Button>
        </div>
      )}
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* product */}
          <FormField
            control={form.control}
            name="product"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Product category<RequiredMark /></FormLabel>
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
                          ? products.find(
                              (product) => product.value === field.value,
                            )?.label
                          : "Select product"}
                        <ChevronsUpDown className="opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>

                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                      <CommandInput placeholder="Search category..." />
                      <CommandList>
                        <CommandEmpty>No category found.</CommandEmpty>
                        <CommandGroup>
                          {products.map((product) => (
                            <CommandItem
                              value={product.value}
                              key={product.value}
                              onSelect={() => {
                                form.setValue("product", product.value, { shouldValidate: true });
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 size-4",
                                  product.value === field.value
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {product.label}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormDescription>
                  This is the product category for billing.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* dealer code */}
          <FormField
            control={form.control}
            name="dealerCode"
            render={({ field }) => (
              <FormItem className="flex flex-col space-y-2">
                <FormLabel className="leading-[1.50rem]">Dealer code<RequiredMark /></FormLabel>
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
                          ? dealers.find(
                              (dealer) => dealer.value === field.value,
                            )?.label
                          : "Select dealer"}
                        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                      <CommandInput placeholder="Search code..." />
                      <CommandList>
                        <CommandEmpty>No dealer code found.</CommandEmpty>
                        <CommandGroup>
                          {dealers.map((dealer) => (
                            <CommandItem
                              value={dealer.value}
                              key={dealer.value}
                              onSelect={(value) => {
                                form.setValue("dealerCode", value, { shouldValidate: true });
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 size-4",
                                  dealer.value === field.value
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {dealer.label}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormDescription>
                  This is the dealer code for billing.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* quantity */}
          <FormField
            control={form.control}
            name="quantity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quantity<RequiredMark /></FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    placeholder="e.g. 1"
                    {...field}
                    value={Number.isFinite(field.value) ? field.value : ""}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === ""
                          ? undefined
                          : parseInt(e.target.value, 10),
                      )
                    }
                  />
                </FormControl>
                <FormDescription>
                  This is product quantity for billing.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* price */}
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price<RequiredMark /></FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    placeholder="e.g. 1500"
                    {...field}
                    value={Number.isFinite(field.value) ? field.value : ""}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === ""
                          ? undefined
                          : parseInt(e.target.value, 10),
                      )
                    }
                  />
                </FormControl>
                <FormDescription>This is price of a product.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* code */}
          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Code<RequiredMark /></FormLabel>
                <FormControl>
                  <Input placeholder="e.g. OSB" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormDescription>
                  This is purchase code of product.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* note */}
          <FormField
            control={form.control}
            name="note"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Note (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. M102" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormDescription>
                  This is model number of product if any.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Fields marked <span className="text-destructive">*</span> are required.
        </p>
        <div className="flex gap-2">
          <Button className="min-h-11 w-full" type="submit" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : editingIndex !== null ? (
              <Pencil className="mr-2 size-4" />
            ) : (
              <Plus className="mr-2 size-4" />
            )}
            {editingIndex !== null ? "Save Changes" : "Add To Invoice"}
          </Button>
          {editingIndex !== null && (
            <Button
              type="button"
              variant="outline"
              onClick={cancelEditing}
              disabled={isLoading}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
      <div className="mt-2">
        <Button
          className="min-h-11 w-full"
          variant="destructive"
          onClick={() => {
            form.reset(emptyItemValues);
            // Clears the item list + editing state and signals the invoice
            // form to reset customer/payment/warranty fields too.
            requestClearAll();
          }}
        >
          <Trash className="mr-2 size-4" />
          Clear All Fields
        </Button>
      </div>
    </Form>
  );
}
