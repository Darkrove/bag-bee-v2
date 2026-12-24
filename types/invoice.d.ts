import { Invoic } from "@prisma/client";

export interface InvoiceItemRequest {
    code: string;
    productCategory: string;
    quantity: number;
    price: number;
    amount: number;
    profit: number;
    note?: string | null;
    dealerCode: string;
  }
  
  export interface InvoiceDataRequest {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    paymentMode: string;
    warrantyPeriod: string;
    deliveryRequired: boolean;
    /** Send the invoice PDF to the customer on WhatsApp after creation. */
    sendWhatsApp?: boolean;
    cashierName: string;
    totalAmount: number;
    totalProfit: number;
    totalQuantity: number;
    items: InvoiceItemRequest[];
  }

  export interface InvoiceUpdateRequest extends Omit<InvoiceDataRequest, "deliveryRequired"> {
    createdAt: string;
  }