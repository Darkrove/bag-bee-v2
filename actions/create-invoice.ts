"use server"

import { auth } from "@/auth"
import { db } from "@/lib/db"
import {
  createDeliveryOtp,
  DELIVERY_OTP_TTL_MS,
  hashDeliveryOtp,
} from "@/lib/delivery-otp"
import { revalidatePath } from "next/cache"
import { sendInvoiceOnWhatsApp } from "@/lib/whatsapp-api"
import type { InvoiceDataRequest } from "@/types/invoice"

export async function createInvoice(data: InvoiceDataRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return {
        status: "error",
        message: "You must be signed in to create an invoice.",
      }
    }

    // Check if customer exists
    let customerId: string | null = null
    const existingCustomer = await db.customer.findFirst({
      where: {
        OR: [
          { phone: data.customerPhone },
          {
            name: data.customerName,
            phone: data.customerPhone,
          },
        ],
      },
    })

    // Create or update customer
    if (existingCustomer) {
      await db.customer.update({
        where: { id: existingCustomer.id },
        data: {
          name: data.customerName,
          phone: data.customerPhone,
          address: data.customerAddress,
          updatedAt: new Date(),
        },
      })
      customerId = existingCustomer.id
    } else {
      const newCustomer = await db.customer.create({
        data: {
          name: data.customerName,
          phone: data.customerPhone,
          address: data.customerAddress,
        },
      })
      customerId = newCustomer.id
    }

    const deliveryOtp = data.deliveryRequired ? createDeliveryOtp() : null
    const deliveryOtpExpiresAt = deliveryOtp
      ? new Date(Date.now() + DELIVERY_OTP_TTL_MS)
      : null

    // Create invoice with customer reference
    const invoice = await db.invoice.create({
      data: {
        customerId,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerAddress: data.customerAddress,
        cashierName: data.cashierName,
        totalAmount: data.totalAmount,
        totalProfit: data.totalProfit,
        totalQuantity: data.totalQuantity,
        paymentMode: data.paymentMode,
        warrantyPeriod: data.warrantyPeriod,
        deliveryRequired: data.deliveryRequired,
        deliveryOtpHash: deliveryOtp
          ? hashDeliveryOtp(deliveryOtp)
          : null,
        deliveryOtpExpiresAt,
        items: {
          create: data.items.map((item) => ({
            productCategory: item.productCategory,
            note: item.note || "",
            quantity: item.quantity,
            price: item.price,
            amount: item.amount,
            code: item.code,
            profit: item.profit,
            dealerCode: item.dealerCode,
          })),
        },
      },
      include: { items: true },
    })

    // WhatsApp sending happens after the invoice is saved and can never
    // fail invoice creation: sendInvoiceOnWhatsApp catches all errors and
    // returns sent / failed / skipped.
    const whatsapp = data.sendWhatsApp
      ? await sendInvoiceOnWhatsApp(invoice, invoice.items)
      : {
          status: "skipped" as const,
          message: "WhatsApp sending was turned off for this invoice.",
        }

    revalidatePath("/dashboard/invoices")
    return {
      status: "success",
      id: invoice.id,
      whatsapp,
      deliveryOtp: deliveryOtp ?? undefined,
      deliveryOtpExpiresAt: deliveryOtpExpiresAt ?? undefined,
    }
  } catch (error) {
    console.error("Error creating invoice:", error)
    return {
      status: "error",
      message: "Failed to create invoice. Please try again.",
    }
  }
}
