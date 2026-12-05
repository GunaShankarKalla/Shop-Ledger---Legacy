'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 20220315, date: '15/03/2022' },
      { id: 20220130, date: '30/01/2022' },
      { id: 20211228, date: '28/12/2021' }
    ]
  };
}

function meeraDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: orders.list default order is newest first by real date', () => {
  const result = orders.list(orderDb());
  assert.deepEqual(result.map(order => order.id), [20220315, 20220130, 20211228]);
});

test('CURRENT BEHAVIOUR: orders.list from date picker YYYY-MM-DD filter', () => {
  const result = orders.list(orderDb(), { from: '2022-01-01' });
  assert.deepEqual(result.map(order => order.id), [20220315, 20220130]);
});

test('CURRENT BEHAVIOUR: orders.list to date picker YYYY-MM-DD filter', () => {
  const result = orders.list(orderDb(), { to: '2022-03-15' });
  assert.deepEqual(result.map(order => order.id), [20220315, 20220130, 20211228]);
});

test('CURRENT BEHAVIOUR: orders.list combined date picker range', () => {
  const result = orders.list(orderDb(), { from: '2022-01-01', to: '2022-03-15' });
  assert.deepEqual(result.map(order => order.id), [20220315, 20220130]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey produces a sortable YYYY-MM-DD key', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('5/3/2022'), '2022-03-05');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.getFiscalYear('31/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('01/04/2022'), 'FY22-23');
});

test('CURRENT BEHAVIOUR: numeric settlement 500 produces Meera balance ₹732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, 500, 'upi', 'cash received');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement "500" is converted to a number', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, '500', 'upi', 'cash received');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected without ledger changes', () => {
  for (const amount of [0, -500]) {
    const db = meeraDb();
    const result = ledger.recordSettlement(db, 7, amount, 'upi', 'invalid amount');

    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
    assert.equal(db.nextSettlementId, 501);
  }
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without ledger changes', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, 'not-a-number', 'upi', 'invalid amount');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: orders sort newest first by real date and date-picker filters include the correct range', () => {
  const db = orderDb();
  assert.deepEqual(orders.list(db).map(order => order.id), [20220315, 20220130, 20211228]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01' }).map(order => order.id), [20220315, 20220130]);
  assert.deepEqual(orders.list(db, { to: '2022-02-01' }).map(order => order.id), [20220130, 20211228]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-02-01' }).map(order => order.id), [20220130]);
});

test('CURRENT BEHAVIOUR: DD/MM/YYYY and YYYY-MM-DD normalize to the same sortable key', () => {
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
});

test('CURRENT BEHAVIOUR: string settlement "500" leaves Meera at ₹732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, '500', 'upi', 'cash received');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: invalid settlements are rejected without changing the ledger', () => {
  for (const amount of [0, -500, 'not-a-number', '', '  ', null, NaN, Infinity]) {
    const db = meeraDb();
    const result = ledger.recordSettlement(db, 7, amount, 'upi', 'invalid amount');

    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
    assert.equal(db.nextSettlementId, 501);
  }
});
