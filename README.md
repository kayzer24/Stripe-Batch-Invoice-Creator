# Stripe Batch Invoice Creator

Create multiple Stripe draft invoices at once for new or existing customers. Built for merchants, platforms, and anyone who needs to invoice in bulk without the Stripe dashboard click-work.

## Features

- **Batch invoicing** — add multiple invoice rows (amount, currency, ref, description) and create them all in one shot
- **New or existing customers** — create a customer on the fly or pick an existing Stripe customer
- **Metadata per invoice** — attach key-value metadata to each row (order IDs, SKUs, etc.)
- **JSON import** — paste a JSON array to fill rows in bulk
- **Finalize & send** — finalize and email all draft invoices with one click
- **Multi-account** — store multiple Stripe accounts (test/live) and switch between them
- **Dark mode** — persistent dark/light toggle
- **Mobile responsive** — works on tablets and phones
- **No database** — invoices are created directly in Stripe, nothing stored locally

## Setup

```bash
npm install
npm start
```

Opens at `http://localhost:3000`.

Requires Node.js 18+.

## How to use

1. **Add a Stripe account** — click "Stripe Accounts" in the header, then `+` to add your publishable and secret keys
2. **New customers** — enter a customer name, fill invoice rows (description, ref, amount, currency), click "Create Draft Invoices"
3. **Existing customers** — switch to the Existing tab, select a customer from the dropdown, add rows and submit
4. **Finalize** — after drafts are created, click "Finalize All Invoices" to finalize and email them
5. **JSON import** — expand "Paste JSON to fill rows", paste an array, and click "Parse & Fill Rows"

## JSON format

```json
[
  {
    "amount": 98.75,
    "currency": "EUR",
    "payment_ref": "INV-001",
    "description": "Consulting services",
    "metadata": {
      "order_id": "123",
      "sku": "ABC"
    }
  }
]
```

Supported fields: `amount`, `currency`, `payment_ref` / `raw_ref`, `description`, `metadata`.

## Tech

- **Backend:** Express, Stripe SDK
- **Frontend:** Vanilla JS, CSS custom properties
- **Fonts:** Sora (headings), Inter (body), JetBrains Mono (data)
