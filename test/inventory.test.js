'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'SKU-1', name: 'Test Product', hsn: '1006', price: 25, stock, reserved };
}

// Keep the same persisted line shape assembled by routes/orders.js.
function orderItem(p, qty) {
  return { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty };
}

test('CURRENT BEHAVIOUR: check allows buying exactly the one sellable unit', () => {
  const p = product(1, 0);
  const result = inventory.check([p], [orderItem(p, 1)]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects a quantity greater than the one sellable unit', () => {
  const p = product(1, 0);
  const result = inventory.check([p], [orderItem(p, 2)]);

  assert.equal(result.ok, false);
});

test('CURRENT BEHAVIOUR: check accepts quantity zero', () => {
  const p = product(1, 0);
  assert.deepEqual(inventory.check([p], [orderItem(p, 0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: reserved stock is excluded and the final sellable unit is allowed', () => {
  const p = product(4, 3);

  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [orderItem(p, 1)]).ok, true);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock but preserves reservations', () => {
  const p = product(10, 3);
  const items = [orderItem(p, 2)];
  const db = {
    products: [p],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items, total: 50 }],
    customers: []
  };

  const before = { stock: p.stock, reserved: p.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: p.stock, reserved: p.reserved };
  const result = orders.cancel(db, 42, 'test cancellation');
  const afterCancel = { stock: p.stock, reserved: p.reserved };

  assert.equal(result.ok, true);
  assert.deepEqual(before, { stock: 10, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 8, reserved: 3 });
  assert.deepEqual(afterCancel, { stock: 10, reserved: 3 });
});

test('customer can buy exactly the remaining sellable quantity, but never more', () => {
  const p = product(4, 3);

  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [orderItem(p, 1)]).ok, true);
  assert.equal(inventory.check([p], [orderItem(p, 2)]).ok, false);
});

test('cancelling a pending order restores physical stock exactly once', () => {
  const p = product(10, 3);
  const items = [orderItem(p, 2)];
  const db = {
    products: [p],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items, total: 50 }],
    customers: []
  };

  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 8, reserved: 3 });

  const firstCancel = orders.cancel(db, 42, 'test cancellation');
  assert.equal(firstCancel.ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 10, reserved: 3 });

  const secondCancel = orders.cancel(db, 42, 'duplicate cancellation');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 10, reserved: 3 });
});
