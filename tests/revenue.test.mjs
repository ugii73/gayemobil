import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getChartMaximum, getRevenueSummary } from '../src/utils/revenue.ts';

const today = new Date(2026, 10, 12, 12);
const sale = (id, date, totalAmount, quantity, unitPurchaseCost) => ({
  id,
  occurredAt: date.toISOString(),
  totalAmount,
  items: [{ quantity, unitPurchaseCost }],
});

test('empty periods are zero with no chart columns', () => {
  for (const period of ['daily', 'weekly', 'monthly']) {
    const result = getRevenueSummary([], period, today);
    assert.equal(result.revenue, 0);
    assert.equal(result.expense, 0);
    assert.equal(result.profit, 0);
    assert.equal(result.transactionCount, 0);
    assert.equal(result.itemCount, 0);
    assert.equal(result.averageTransaction, 0);
    assert.equal(getChartMaximum(result.points), 0);
  }
});

test('one sale lands in its daily hour, weekday and month day', () => {
  const record = sale('one', new Date(2026, 10, 12, 14, 30), 300, 2, 90);
  const daily = getRevenueSummary([record], 'daily', today);
  const weekly = getRevenueSummary([record], 'weekly', today);
  const monthly = getRevenueSummary([record], 'monthly', today);
  for (const result of [daily, weekly, monthly]) {
    assert.deepEqual([result.revenue, result.expense, result.profit, result.transactionCount, result.itemCount, result.averageTransaction], [300, 180, 120, 1, 2, 300]);
    assert.equal(result.points.reduce((sum, point) => sum + point.amount, 0), 300);
  }
  assert.equal(daily.points[4].amount, 300);
  assert.equal(weekly.points[3].amount, 300);
  assert.equal(monthly.points[11].amount, 300);
});

test('multiple sales respect each period boundary and average', () => {
  const records = [
    sale('monday', new Date(2026, 10, 9, 9), 100, 1, 120),
    sale('today-1', new Date(2026, 10, 12, 8), 200, 2, 50),
    sale('today-2', new Date(2026, 10, 12, 22), 400, 4, 30),
    sale('previous-week', new Date(2026, 10, 8, 23), 800, 1, 10),
    sale('previous-month', new Date(2026, 9, 31, 12), 900, 1, 10),
  ];
  const daily = getRevenueSummary(records, 'daily', today);
  const weekly = getRevenueSummary(records, 'weekly', today);
  const monthly = getRevenueSummary(records, 'monthly', today);
  assert.deepEqual([daily.revenue, daily.expense, daily.profit, daily.transactionCount, daily.itemCount, daily.averageTransaction], [600, 220, 380, 2, 6, 300]);
  assert.deepEqual([weekly.revenue, weekly.expense, weekly.profit, weekly.transactionCount, weekly.itemCount], [700, 340, 360, 3, 7]);
  assert.deepEqual([monthly.revenue, monthly.transactionCount, monthly.itemCount], [1500, 4, 8]);
  assert.equal(weekly.points[0].amount, 100);
  assert.equal(weekly.points[3].amount, 600);
  assert.equal(monthly.points.length, 30);
  assert.equal(getChartMaximum(daily.points), 500);
});
