import { InvoiceItemRequest } from '@/types/invoice';
import { InvoiceItem } from '@prisma/client';
import { create } from 'zustand'

interface Item {
  productCategory: string;
  quantity: string;
  price: string;
  amount: string;
  profit: string;
  note?: string;
  code: string;
  dealerCode: string;
}

export interface InvoicePreviewState {
  invoiceId: number | null;
  customerName: string;
  contact: string;
  address: string;
  mode: string;
  warranty: string;
  deliveryRequired: boolean;
  /** datetime-local value when editing; empty for a new invoice (today). */
  createdAt: string;
  isSubmitting: boolean;
}

export const emptyPreview: InvoicePreviewState = {
  invoiceId: null,
  customerName: "",
  contact: "",
  address: "",
  mode: "",
  warranty: "",
  deliveryRequired: false,
  createdAt: "",
  isSubmitting: false,
};

interface StoreState {
  items: InvoiceItemRequest[];
  editingIndex: number | null;
  /** Whether the Add/Edit Item modal is open. */
  itemModalOpen: boolean;
  setItemModalOpen: (open: boolean) => void;
  /**
   * Which invoice form session currently owns the shared item list:
   * "create" for a new invoice, "edit:<id>" when editing an existing one,
   * or null when no form is mounted. The item list lives in a global store
   * shared by the product form and the invoice form, so ownership is how we
   * stop one screen's items leaking into another (e.g. opening Create
   * Invoice after backing out of Edit Invoice showed the edited invoice's
   * items). A form claims the store when it mounts and releases it when it
   * unmounts; releasing clears the items.
   */
  ownerKey: string | null;
  /**
   * Incremented by "Clear All Fields" so the invoice form (a separate
   * component from the product form that renders the button) can also reset
   * its customer/payment/warranty fields.
   */
  clearSignal: number;
  /**
   * Live snapshot of the customer/payment fields for the invoice preview.
   * The invoice form owns these fields (react-hook-form); it mirrors them
   * here so the preview column / mobile preview tab can render alongside
   * the form without lifting the whole form state up. Reset with the
   * session so one invoice's details never preview on another screen.
   */
  preview: InvoicePreviewState;
  setPreview: (preview: Partial<InvoicePreviewState>) => void;
  addItem: (item: InvoiceItemRequest) => void;
  updateItem: (index: number, item: InvoiceItemRequest) => void;
  setItems: (items: InvoiceItemRequest[]) => void;
  deleteItem: (index: number) => void;
  clearItems: () => void;
  setEditingIndex: (index: number | null) => void;
  /** Claim the store for a form session, seeding it with the given items. */
  beginSession: (ownerKey: string, items: InvoiceItemRequest[]) => void;
  /**
   * Release the store when a form unmounts. Only clears if that session
   * still owns the store, so a late cleanup can't wipe a newer session.
   */
  endSession: (ownerKey: string) => void;
  /** Clear items + editing state and signal the customer form to reset. */
  requestClearAll: () => void;
}

export const useStore = create<StoreState>((set) => ({
  items: [],
  editingIndex: null,
  itemModalOpen: false,
  setItemModalOpen: (itemModalOpen) => set({ itemModalOpen }),
  ownerKey: null,
  clearSignal: 0,
  preview: emptyPreview,
  setPreview: (preview) =>
    set((state) => ({ preview: { ...state.preview, ...preview } })),
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  updateItem: (index, item) => set((state) => ({
    items: state.items.map((existing, i) => (i === index ? item : existing)),
    editingIndex: null,
  })),
  setItems: (items) => set({ items, editingIndex: null }),
  deleteItem: (index) => set((state) => ({
    items: state.items.filter((_, i) => i !== index),
    editingIndex:
      state.editingIndex === null || state.editingIndex === index
        ? null
        : state.editingIndex > index
          ? state.editingIndex - 1
          : state.editingIndex,
  })),
  // Note: clearItems deliberately keeps ownerKey — it is used after a
  // successful create/save while the same form session is still mounted,
  // and that session must still release (and clear) the store on unmount.
  clearItems: () =>
    set((state) => ({
      items: [],
      editingIndex: null,
      itemModalOpen: false,
      preview: { ...emptyPreview, invoiceId: state.preview.invoiceId },
    })),
  setEditingIndex: (editingIndex) => set({ editingIndex }),
  beginSession: (ownerKey, items) =>
    set({ ownerKey, items, editingIndex: null, itemModalOpen: false, preview: emptyPreview }),
  endSession: (ownerKey) =>
    set((state) =>
      state.ownerKey === ownerKey
        ? { ownerKey: null, items: [], editingIndex: null, itemModalOpen: false, preview: emptyPreview }
        : state,
    ),
  requestClearAll: () =>
    set((state) => ({
      items: [],
      editingIndex: null,
      itemModalOpen: false,
      preview: { ...emptyPreview, invoiceId: state.preview.invoiceId, createdAt: state.preview.createdAt },
      clearSignal: state.clearSignal + 1,
    })),
}));
