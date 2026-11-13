import assert from 'node:assert/strict';
import test from 'node:test';
import { filterHistory, groupHistory, historyRecords } from '../src/data/history.ts';

const now = new Date(2026, 10, 12, 12);
const at = (daysAgo, hour) => new Date(2026, 10, 12 - daysAgo, hour).toISOString();
const product = { id: 'p1', name: 'Kırmızı Kalem', barcode: '1234567890123' };
const other = { id: 'p2', name: 'Mavi Kitap', barcode: '9876543210987' };
const records = [
  { type: 'sale', id: 'old', occurredAt: at(40, 9), product, totalAmount: 15, quantity: 1 },
  { type: 'stock', id: 'stock', occurredAt: at(1, 18), product, quantityChange: -2 },
  { type: 'sale', id: 'today', occurredAt: at(0, 10), product, totalAmount: 30, quantity: 2 },
  { type: 'stock', id: 'today-later', occurredAt: at(0, 11), product, quantityChange: 1 },
  { type: 'sale', id: 'other', occurredAt: at(2, 16), product: other, totalAmount: 50, quantity: 1 },
  { type: 'stock', id: 'week', occurredAt: at(6, 8), product: other, quantityChange: 4 },
  { type: 'sale', id: 'outside-week', occurredAt: at(7, 11), product, totalAmount: 40, quantity: 1 },
];

test('empty production source remains empty through filters and grouping', () => {
  assert.equal(historyRecords.length, 0);
  assert.deepEqual(groupHistory(filterHistory(historyRecords, '', 'all', 'sevenDays', now), now), []);
});

test('date, type, product name and barcode filters compose', () => {
  assert.deepEqual(filterHistory(records, 'KIRMIZI', 'sale', 'sevenDays', now).map((r) => r.id), ['today']);
  assert.deepEqual(filterHistory(records, '123456', 'stock', 'sevenDays', now).map((r) => r.id), ['today-later', 'stock']);
  assert.deepEqual(filterHistory(records, '9876', 'all', 'today', now), []);
  assert.deepEqual(filterHistory(records, '', 'all', 'thirtyDays', now).map((r) => r.id), ['today-later', 'today', 'stock', 'other', 'week', 'outside-week']);
  assert.equal(filterHistory(records, '', 'all', 'allTime', now).length, records.length);
});

test('sections and rows sort newest first with Turkish relative headings', () => {
  const sections = groupHistory(filterHistory(records, '', 'all', 'sevenDays', now), now);
  assert.deepEqual(sections.map((s) => s.title), ['Bugün', 'Dün', '10 Kasım 2026', '6 Kasım 2026']);
  assert.deepEqual(sections.flatMap((s) => s.data.map((r) => r.id)), ['today-later', 'today', 'stock', 'other', 'week']);
});
