# WhatsApp invoice sending — setup guide

When an invoice is created with **“Send invoice on WhatsApp”** ticked, the app
sends the invoice PDF to the customer's WhatsApp number automatically, using
Meta's official **WhatsApp Cloud API** directly (no middleman company, no
monthly platform fee). You can also resend from the invoice page with the
**Send on WhatsApp** button.

Until you finish this setup, nothing changes: the checkbox/button show
“WhatsApp is not configured yet” and invoices are created exactly as before.

**Cost:** Meta charges per delivered message. An invoice message is a
*utility* template — about **₹0.115 + GST per message** in India
(1,000 invoices ≈ ₹115 + GST). Rates are set by Meta and can change.

**Customer consent:** only send to customers who agreed to receive their
invoice on WhatsApp. The checkbox on the create-invoice form is your control —
untick it when the customer hasn't agreed or the number isn't theirs.

---

## What you need

1. A Facebook account (yours) with two-factor authentication on.
2. A **dedicated phone number** for WhatsApp sending. It must be able to
   receive an SMS/voice code, and it **cannot be active on the regular
   WhatsApp or WhatsApp Business app** at the same time. Most shops buy a
   separate SIM for this. (Your existing shop number can keep using the
   WhatsApp app as usual.)
3. Business documents if Meta asks for verification (GST certificate, Shop &
   Establishment licence, etc.). Verification is not required to start — new
   accounts can message up to 250 different customers per day — but it raises
   limits later.
4. A payment method (card) for Meta billing, in INR.

## Step 1 — Meta Business Portfolio + WhatsApp account

1. Go to [business.facebook.com](https://business.facebook.com) and create a
   **Business Portfolio** named *Famous Bag House* (use the legal business
   name and address).
2. Go to [developers.facebook.com](https://developers.facebook.com) →
   **My Apps → Create App** → type **Business** → name it e.g.
   *Famous Bag Invoices* → link it to your Business Portfolio.
3. In the app dashboard, add the **WhatsApp** product. Meta creates a
   WhatsApp Business Account (WABA) and gives you a free **test number** —
   use it first (Step 6) before connecting your real number.

## Step 2 — Add your real number (after testing)

1. In **WhatsApp Manager** (business.facebook.com → WhatsApp accounts →
   your account → Phone numbers), click **Add phone number**.
2. Enter the dedicated number, verify it with the SMS/voice code.
3. Set the **display name** customers will see: `Famous Bag House`.
   Meta reviews this; keep it matching your business name exactly.
4. Note the **Phone number ID** shown under the number (a long numeric ID —
   this is *not* the phone number itself). You'll need it in Step 5.

## Step 3 — Payment method

In Business Settings → **Billing / Payments**, add a payment method and make
sure billing currency is **INR**. Without it, Meta stops delivering paid
template messages.

## Step 4 — Create the message template

Templates are pre-approved messages; the first message to a customer must be
one. Create exactly this template:

1. WhatsApp Manager → **Message templates → Create template**.
2. **Name:** `invoice_receipt`
3. **Category:** **Utility**
4. **Language:** **English** (code `en`)
5. **Header:** choose **Document** (the app attaches the invoice PDF here).
   Upload any sample PDF when Meta asks for an example.
6. **Body:** paste this text exactly:

   ```
   Dear {{1}}, thank you for shopping at Famous Bag House. Your invoice {{2}} for {{3}} is attached as a PDF. Please keep it for warranty and exchange.
   ```

   - `{{1}}` = customer name, `{{2}}` = invoice number (e.g. `#2057`),
     `{{3}}` = total (e.g. `₹1,700.00`). The app fills these in.
   - Sample values for Meta's review: `Rahul Sharma`, `#2057`, `₹1,700.00`.
7. No footer/buttons needed. Submit and wait for approval (usually minutes,
   up to 24 hours).

> If you change the template name/language, set `WHATSAPP_TEMPLATE_NAME` /
> `WHATSAPP_TEMPLATE_LANGUAGE` in Vercel to match (Step 5).

## Step 5 — Permanent access token + Vercel env vars

The temporary token in the developer dashboard expires in 24 hours — don't
use it in production. Create a permanent one:

1. Business Settings → **Users → System users → Add** → name e.g.
   `famous-bag-app`, role **Admin** (or Employee with WhatsApp permissions).
2. **Add assets** → assign your WhatsApp Business Account with full control.
3. **Generate new token** → select your app → tick permissions
   `whatsapp_business_messaging` and `whatsapp_business_management` →
   expiry **Never** → copy the token (shown once).

Then in **Vercel → your project → Settings → Environment Variables** add:

| Variable | Value |
|---|---|
| `WHATSAPP_ACCESS_TOKEN` | the permanent system-user token |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID from Step 2 |
| `WHATSAPP_TEMPLATE_NAME` | `invoice_receipt` (only if different) |
| `WHATSAPP_TEMPLATE_LANGUAGE` | `en` (only if different) |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | any secret phrase you invent |
| `WHATSAPP_APP_SECRET` | App secret from developers.facebook.com → your app → Settings → Basic |

Redeploy after adding them. Never share the access token in chat/email or
commit it to GitHub.

## Step 6 — Test first with Meta's test number

1. In the developer dashboard → WhatsApp → **API Setup**, Meta gives a test
   sender number. Add your own mobile as a test recipient (up to 5).
2. Put the **test** Phone number ID + a token in Vercel (or a preview
   deployment), create a small test invoice with your own number as the
   customer, keep “Send invoice on WhatsApp” ticked.
3. You should receive the template message with the PDF attached, and the app
   should toast “Invoice sent on WhatsApp to +91 ••••••XXXX”.
4. Then swap in the real Phone number ID + permanent token and redeploy.

## Step 7 — Webhook (delivery status, optional but recommended)

So Meta can report delivered/read/failed (currently logged on the server;
showing status in the app is a later phase):

1. Developer dashboard → WhatsApp → **Configuration → Webhook → Edit**.
2. **Callback URL:** `https://bag-bee-v2.vercel.app/api/whatsapp/webhook`
3. **Verify token:** the same phrase you set as
   `WHATSAPP_WEBHOOK_VERIFY_TOKEN` in Vercel.
4. Click **Verify and save**, then **Manage** → subscribe to the **messages**
   field.

## Troubleshooting

- **Checkbox says “not configured”** — `WHATSAPP_ACCESS_TOKEN` or
  `WHATSAPP_PHONE_NUMBER_ID` missing in Vercel, or you didn't redeploy.
- **“(#132000) Number of parameters does not match”** — template body must
  have exactly 3 variables and a Document header, as in Step 4.
- **“(#132001) Template name does not exist”** — template not approved yet,
  or name/language env vars don't match the approved template.
- **“(#131030) Recipient phone number not in allowed list”** — you're still
  on the test number; add the recipient in API Setup or switch to the real
  number.
- **Message sent but not delivered** — customer number may not be on
  WhatsApp, or payment method missing. Check Vercel function logs for
  `WhatsApp status:` lines from the webhook.
- **Invoice creation never fails because of WhatsApp** — if sending fails you
  get a toast with the reason and can resend from the invoice page.
