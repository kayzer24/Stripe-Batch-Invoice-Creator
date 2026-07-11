const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function requireStripe(req, res, next) {
  const secretKey = req.body.secretKey || req.query.secretKey || req.headers['x-stripe-secret-key'];
  if (!secretKey) return res.status(400).json({ error: 'No Stripe account selected. Open Settings and click an account to activate it.' });
  try {
    req.stripe = require('stripe')(secretKey);
    next();
  } catch (e) {
    res.status(400).json({ error: 'Invalid secret key.' });
  }
}

app.get('/api/customers', requireStripe, async (req, res) => {
  try {
    const customers = await req.stripe.customers.list({ limit: 100 });
    res.json({ customers: customers.data.map(c => ({
      id: c.id,
      name: c.name || c.email || 'No name',
      email: c.email,
    })) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function randomEmail(name) {
  const slug = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 12) || 'customer';
  const rand = Math.random().toString(36).substring(2, 8);
  return `${slug}_${rand}@example.com`;
}

app.post('/api/create-invoices', requireStripe, async (req, res) => {
  const { invoices } = req.body;
  if (!invoices || !Array.isArray(invoices) || invoices.length === 0) {
    return res.status(400).json({ error: 'invoices array is required' });
  }

  let customerId;
  let customerName;

  if (invoices[0].customerId) {
    customerId = invoices[0].customerId;
    customerName = 'Existing customer';
  } else {
    customerName = invoices[0].customerName;
    const email = randomEmail(customerName);
    const customer = await req.stripe.customers.create({ name: customerName, email });
    customerId = customer.id;
  }

  const results = [];

  for (const inv of invoices) {
    try {
      const invoiceParams = {
        customer: customerId,
        currency: inv.currency.toLowerCase(),
        collection_method: 'send_invoice',
        days_until_due: 30,
      };
      if (inv.referenceNumber) {
        invoiceParams.number = inv.referenceNumber;
      }
      const lineDesc = inv.description || (inv.referenceNumber ? `Invoice ${inv.referenceNumber}` : 'Invoice item');
      if (inv.referenceNumber || inv.description) {
        invoiceParams.description = inv.referenceNumber
          ? `Ref: ${inv.referenceNumber}${inv.description ? ' - ' + inv.description : ''}`
          : inv.description;
      }
      if (inv.metadata && typeof inv.metadata === 'object') {
        invoiceParams.metadata = inv.metadata;
      }
      const invoice = await req.stripe.invoices.create(invoiceParams);

      await req.stripe.invoiceItems.create({
        customer: customerId,
        amount: Math.round(inv.amount * 100),
        currency: inv.currency.toLowerCase(),
        description: lineDesc,
        invoice: invoice.id,
      });

      results.push({
        status: 'success',
        invoiceId: invoice.id,
        invoiceNumber: invoice.number,
        customerId,
        customerName,
        amount: inv.amount,
        currency: inv.currency.toLowerCase(),
        referenceNumber: inv.referenceNumber,
        description: inv.description || '',
      });
    } catch (err) {
      results.push({
        status: 'error',
        error: err.message,
        customerName,
        referenceNumber: inv.referenceNumber,
      });
    }
  }

  res.json({ results, customerId, customerName });
});

app.post('/api/finalize-invoices', requireStripe, async (req, res) => {
  const { invoiceIds, customerName } = req.body;
  if (!invoiceIds || !Array.isArray(invoiceIds) || invoiceIds.length === 0) {
    return res.status(400).json({ error: 'invoiceIds array is required' });
  }
  const custName = customerName || 'Existing customer';

  const results = [];

  for (const id of invoiceIds) {
    try {
      const finalized = await req.stripe.invoices.finalizeInvoice(id);
      const sent = await req.stripe.invoices.sendInvoice(finalized.id);

      results.push({
        status: 'success',
        invoiceId: sent.id,
        invoiceNumber: sent.number,
        hostedUrl: sent.hosted_invoice_url,
        pdfUrl: sent.invoice_pdf,
        payload: sent,
      });
    } catch (err) {
      results.push({
        status: 'error',
        invoiceId: id,
        error: err.message,
      });
    }
  }

  res.json({ results });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
