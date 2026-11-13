const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/utils/revenue.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const revenue = { exports: {} };
new Function('module', 'exports', compiled)(revenue, revenue.exports);
const { getRevenuePointLabel, getRevenueRange, getRevenueSummary } = revenue.exports;

const now = new Date('2026-11-13T12:00:00Z');
const daily = getRevenueRange('daily', now);
assert.equal(daily.start.toISOString(), '2026-11-12T21:00:00.000Z');
assert.equal(daily.end.toISOString(), '2026-11-13T21:00:00.000Z');
const weekly = getRevenueRange('weekly', now);
assert.equal(weekly.start.toISOString(), '2026-11-08T21:00:00.000Z');
assert.equal(weekly.end.toISOString(), '2026-11-15T21:00:00.000Z');
const monthly = getRevenueRange('monthly', now);
assert.equal(monthly.start.toISOString(), '2026-10-31T21:00:00.000Z');
assert.equal(monthly.end.toISOString(), '2026-11-30T21:00:00.000Z');

const sales = [
  { id: 'outside', occurredAt: '2026-11-12T20:59:59Z', totalAmount: 999, items: [{ quantity: 1, unitPurchaseCost: 50 }] },
  { id: 'morning', occurredAt: '2026-11-12T21:00:00Z', totalAmount: 200, items: [{ quantity: 2, unitPurchaseCost: 30 }] },
  { id: 'evening', occurredAt: '2026-11-13T20:59:59Z', totalAmount: 100, items: [{ quantity: 1, unitPurchaseCost: 40 }] },
  { id: 'tomorrow', occurredAt: '2026-11-13T21:00:00Z', totalAmount: 700, items: [{ quantity: 1, unitPurchaseCost: 60 }] },
];
const day = getRevenueSummary(sales, 'daily', now);
assert.equal(day.revenue, 300);
assert.equal(day.expense, 100);
assert.equal(day.profit, 200);
assert.equal(day.transactionCount, 2);
assert.equal(day.itemCount, 3);
assert.equal(day.averageTransaction, 150);
assert.equal(day.points.length, 24);
assert.equal(day.points[0].amount, 200);
assert.equal(day.points[23].amount, 100);
assert.equal(getRevenuePointLabel('daily', daily.start, 14), '14:00');

const week = getRevenueSummary(sales, 'weekly', now);
assert.equal(week.points.length, 7);
assert.equal(week.points[3].amount, 999);
assert.equal(week.points[4].amount, 300);
assert.match(getRevenuePointLabel('weekly', weekly.start, 4), /13.*Kas/);
const month = getRevenueSummary(sales, 'monthly', now);
assert.equal(month.points.length, 30);
assert.equal(month.points[11].amount, 999);
assert.equal(month.points[12].amount, 300);
assert.equal(month.points[13].amount, 700);
assert.match(getRevenuePointLabel('monthly', monthly.start, 12), /13.*Kas/);

const missingCost = getRevenueSummary([
  { id: 'missing', occurredAt: '2026-11-13T09:00:00Z', totalAmount: 100, items: [{ quantity: 1, unitPurchaseCost: null }] },
], 'daily', now);
assert.equal(missingCost.revenue, 100);
assert.equal(missingCost.expense, null);
assert.equal(missingCost.profit, null);

console.log('Ciro tarih aralıkları ve günlük/haftalık/aylık hesaplamalar doğrulandı.');
