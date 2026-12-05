'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn) {
  return { name, sku: name.toUpperCase().replace(/ /g, '-'), price, qty, hsn, gstRate: null };
}

const cases = [
  {
    name: 'order #1001: mixed 5% and 12% items, no coupon', id: 1001, coupon: '',
    items: [item('Rice', 640, 1, '1006'), item('Ghee', 450, 1, '0405')],
    invoiceExpected: { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176, gstPercents: [5, 12] },
    checkoutExpected: { subtotal: 1090, discount: 0, tax: 86, total: 1176 }
  },
  {
    name: 'order #1002: SAVE10 below the discount cap', id: 1002, coupon: 'SAVE10',
    items: [item('Rice', 640, 1, '1006'), item('Tea', 140, 1, '0902')],
    invoiceExpected: { subtotal: 780, discount: 78, tax: 51.48, cgst: 25.74, sgst: 25.74, total: 753.48, gstPercents: [5, 18] },
    checkoutExpected: { subtotal: 780, discount: 78, tax: 51.48, total: 753.48 }
  },
  {
    name: 'order #1004: SAVE10 on ₹2,240 with the ₹150 cap', id: 1004, coupon: 'SAVE10',
    items: [item('Groundnut Oil', 1120, 2, '1508')],
    invoiceExpected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, gstPercents: [5] },
    checkoutExpected: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  },
  {
    name: 'order #1008: all 18% items, no coupon', id: 1008, coupon: '',
    items: [item('Coffee', 400, 1, '0901'), item('Syrup', 600, 1, '2106')],
    invoiceExpected: { subtotal: 1000, discount: 0, tax: 180, cgst: 90, sgst: 90, total: 1180, gstPercents: [18, 18] },
    checkoutExpected: { subtotal: 1000, discount: 0, tax: 180, total: 1180 }
  }
];

for (const scenario of cases) {
  test(`CURRENT BEHAVIOUR: ${scenario.name}`, () => {
    const order = { id: scenario.id, coupon: scenario.coupon, items: scenario.items };
    const invoiceFigures = invoice.computeInvoiceFigures(order);
    const checkoutFigures = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      gstPercents: invoiceFigures.rows.map(row => row.gstPercent)
    }, scenario.invoiceExpected);
    assert.deepEqual({
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      total: checkoutFigures.total
    }, scenario.checkoutExpected);
  });
}


test('invoice matches checkout totals, GST slabs, and post-discount line tax', () => {
  for (const scenario of cases) {
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);
    const figures = invoice.computeInvoiceFigures({
      id: scenario.id,
      coupon: scenario.coupon,
      items: scenario.items
    });

    assert.deepEqual({
      subtotal: figures.subtotal,
      discount: figures.discount,
      tax: figures.tax,
      cgst: figures.cgst,
      sgst: figures.sgst,
      total: figures.total,
      rows: figures.rows.map(row => ({ gstPercent: row.gstPercent, lineTax: row.lineTax }))
    }, {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      rows: checkout.lines.map(line => ({ gstPercent: line.gstPercent, lineTax: line.tax }))
    }, `invoice should match checkout for order #${scenario.id}`);
  }
});

test('CURRENT BEHAVIOUR: printable invoice renders checkout-matching order', () => {
  const scenario = cases[0];
  const html = invoice.render({
    id: scenario.id,
    date: '05/12/2026',
    status: 'completed',
    customer: 'Walk-in',
    coupon: scenario.coupon,
    items: scenario.items,
    total: pricing.computeTotals(scenario.items, scenario.coupon).total
  });

  assert.match(html, /Invoice Total/);
  assert.doesNotMatch(html, /Reconciliation Notice/);
});

const savedOrderCases = [
  { id: 1001, coupon: '', items: [item('Assam CTC Masala Chai', 140, 2, '0902'), item('Toor Dal', 165, 2, '0713')], total: 676.9, tax: 66.9, discount: 0 },
  { id: 1002, coupon: 'SAVE10', items: [item('Rice', 640, 1, '1006'), item('Sunflower Oil', 190, 2, '1512')], total: 963.9, tax: 45.9, discount: 102 },
  { id: 1003, coupon: 'FLAT50', items: [item('Butter', 260, 1, '0405'), item('Tea', 140, 1, '0902')], total: 399.35, tax: 49.35, discount: 50 },
  { id: 1004, coupon: 'SAVE10', items: [item('Groundnut Oil', 1120, 2, '1508')], total: 2194.5, tax: 104.5, discount: 150 },
  { id: 1005, coupon: 'FLAT50', items: [item('Rice', 640, 1, '1006'), item('Kokum Sherbet', 180, 2, '2106')], total: 1041.96, tax: 91.96, discount: 50 },
  { id: 1006, coupon: 'WELCOME', items: [item('Ghee', 450, 2, '0405'), item('Coffee', 310, 1, '0901')], total: 1305.11, tax: 155.61, discount: 60.5 },
  { id: 1007, coupon: '', items: [item('Ghee', 450, 2, '0405'), item('Sunflower Oil', 190, 2, '1512')], total: 1407, tax: 127, discount: 0 },
  { id: 1008, coupon: '', items: [item('Tea', 140, 1, '0902'), item('Kokum Sherbet', 180, 2, '2106')], total: 590, tax: 90, discount: 0 }
];

for (const scenario of savedOrderCases) {
  test(`CURRENT BEHAVIOUR: saved order #${scenario.id} invoice matches billed figures`, () => {
    const order = { id: scenario.id, coupon: scenario.coupon, items: scenario.items };
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);
    const figures = invoice.computeInvoiceFigures(order);

    assert.equal(checkout.subtotal, scenario.items.reduce((sum, line) => sum + line.price * line.qty, 0));
    assert.equal(checkout.discount, scenario.discount);
    assert.equal(checkout.tax, scenario.tax);
    assert.equal(checkout.total, scenario.total);
    assert.equal(figures.subtotal, checkout.subtotal);
    assert.equal(figures.discount, checkout.discount);
    assert.equal(figures.tax, checkout.tax);
    assert.equal(figures.total, checkout.total);
    assert.deepEqual(figures.rows.map(row => row.gstPercent), checkout.lines.map(line => line.gstPercent));
    assert.deepEqual(figures.rows.map(row => row.lineTax), checkout.lines.map(line => line.tax));
  });
}

test('CURRENT BEHAVIOUR: WHOLESALE15 percent discount is capped at ₹400 before GST', () => {
  const items = [item('Ghee', 450, 4, '0405'), item('Coffee', 310, 4, '0901')];
  const checkout = pricing.computeTotals(items, 'WHOLESALE15');
  const figures = invoice.computeInvoiceFigures({ items, coupon: 'WHOLESALE15' });

  assert.equal(checkout.discount, 400);
  assert.equal(figures.discount, 400);
  assert.equal(figures.tax, checkout.tax);
  assert.equal(figures.total, checkout.total);
});

test('CURRENT BEHAVIOUR: inactive DIWALI20 coupon gives no invoice discount', () => {
  const items = [item('Ghee', 450, 2, '0405'), item('Coffee', 310, 2, '0901')];
  const checkout = pricing.computeTotals(items, 'DIWALI20');
  const figures = invoice.computeInvoiceFigures({ items, coupon: 'DIWALI20' });

  assert.equal(checkout.discount, 0);
  assert.equal(figures.discount, 0);
  assert.equal(figures.tax, checkout.tax);
  assert.equal(figures.total, checkout.total);
});

test('CURRENT BEHAVIOUR: explicit GST rate wins over HSN and unknown HSN uses default', () => {
  const items = [
    { ...item('Override percent', 100, 1, '1006'), gstRate: 12 },
    { ...item('Override decimal', 100, 1, '0405'), gstRate: 0.05 },
    item('Unknown HSN', 100, 1, '9999')
  ];
  const checkout = pricing.computeTotals(items, '');
  const figures = invoice.computeInvoiceFigures({ items, coupon: '' });

  assert.deepEqual(figures.rows.map(row => row.gstPercent), [12, 5, 18]);
  assert.equal(figures.tax, 35);
  assert.equal(figures.tax, checkout.tax);
  assert.equal(figures.total, checkout.total);
});

test('CURRENT BEHAVIOUR: invoice preserves checkout line-level cent rounding', () => {
  const items = Array.from({ length: 4 }, (_, index) => item(`Small item ${index + 1}`, 0.1, 1, '1006'));
  const checkout = pricing.computeTotals(items, '');
  const figures = invoice.computeInvoiceFigures({ items, coupon: '' });

  assert.equal(checkout.tax, 0.04);
  assert.equal(figures.tax, 0.04);
  assert.equal(figures.total, checkout.total);
  assert.deepEqual(figures.rows.map(row => row.lineTax), [0.01, 0.01, 0.01, 0.01]);
});
