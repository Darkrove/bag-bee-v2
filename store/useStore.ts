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

interface StoreState {
  items: InvoiceItemRequest[];
  editingIndex: number | null;
  addItem: (item: InvoiceItemRequest) => void;
  updateItem: (index: number, item: InvoiceItemRequest) => void;
  setItems: (items: InvoiceItemRequest[]) => void;
  deleteItem: (index: number) => void;
  clearItems: () => void;
  setEditingIndex: (index: number | null) => void;
}

export const useStore = create<StoreState>((set) => ({
  items: [],
  editingIndex: null,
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
  clearItems: () => set({ items: [], editingIndex: null }),
  setEditingIndex: (editingIndex) => set({ editingIndex }),
}));