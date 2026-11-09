import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeStore, filterProducts, productHistory } from './store.js'
const products = [
  { id: 'A', name: 'Gạo thơm', category: 'Thực phẩm', openingStock: 10, minimumStock: 5, cost: 20, price: 30 },
  { id: 'B', name: 'Sữa tươi', category: 'Đồ uống', openingStock: 2, minimumStock: 3, cost: 10, price: 15 },
]
const transactions = [
  { id: '1', date: '2026-11-08', productId: 'A', type: 'sale', quantity: 3, unitPrice: 30 },
  { id: '2', date: '2026-11-09', productId: 'A', type: 'receipt', quantity: 5, unitPrice: 20 },
  { id: '3', date: '2026-11-09', productId: 'A', type: 'sale', quantity: 2, unitPrice: 30 },
  { id: '4', date: '2026-11-09', productId: 'B', type: 'sale', quantity: 2, unitPrice: 15 },
]
test('totals exclude receipts and inventory reconciles', () => {
  const result = summarizeStore(products, transactions, '2026-11-09')
  assert.equal(result.revenue, 180)
  assert.equal(result.todayRevenue, 90)
  assert.equal(result.unitsSold, 7)
  assert.equal(result.stockUnits, 10)
  assert.equal(result.stockValue, 200)
  assert.equal(result.lowStockCount, 1)
  assert.equal(result.products[0].stock, 10)
  assert.equal(result.products[1].stock, 0)
})
test('summary excludes future transactions', () => {
  const result = summarizeStore(products, transactions, '2026-11-08')
  assert.equal(result.revenue, 90)
  assert.equal(result.stockUnits, 9)
})
test('negative inventory is rejected', () => {
  assert.throws(() => summarizeStore(products, [{...transactions[0], quantity: 100}], '2026-11-09'), /Tồn kho âm/)
})
test('search handles accents and combines filters', () => {
  const {products: rows} = summarizeStore(products, transactions, '2026-11-09')
  assert.deepEqual(filterProducts(rows, 'gao', 'all', 'all').map(p => p.id), ['A'])
  assert.deepEqual(filterProducts(rows, '', 'Đồ uống', 'low').map(p => p.id), ['B'])
  assert.deepEqual(filterProducts(rows, 'không có', 'all', 'all'), [])
})
test('history filters selected product and sorts newest first', () => {
  const rows = productHistory(transactions, 'A')
  assert.equal(rows.length, 3)
  assert.equal(rows[0].date, '2026-11-09')
  assert.ok(rows.every(row => row.productId === 'A'))
})

test('empty store has zero totals without placeholder numbers', () => {
  const result = summarizeStore([], [], '2026-11-09')
  assert.equal(result.revenue, 0)
  assert.equal(result.stockUnits, 0)
  assert.deepEqual(result.dailySales, [])
})
test('unknown products and invalid quantities are rejected', () => {
  assert.throws(() => summarizeStore(products, [{...transactions[0], productId: 'UNKNOWN'}], '2026-11-09'), /Không có sản phẩm/)
  assert.throws(() => summarizeStore(products, [{...transactions[0], quantity: -1}], '2026-11-09'), /không hợp lệ/)
})
test('demo fixture reconciles on every date and all transaction IDs are unique', async () => {
  const { readFile } = await import('node:fs/promises')
  const fixture = JSON.parse(await readFile(new URL('../../../configs/demo_store.json', import.meta.url), 'utf8'))
  assert.equal(new Set(fixture.transactions.map(row => row.id)).size, fixture.transactions.length)
  for (const date of new Set(fixture.transactions.map(row => row.date))) {
    const result = summarizeStore(fixture.products, fixture.transactions, date)
    assert.ok(result.products.every(row => row.stock >= 0))
  }
  const result = summarizeStore(fixture.products, fixture.transactions, fixture.asOf)
  const sales = fixture.transactions.filter(row => row.type === 'sale')
  assert.equal(result.revenue, sales.reduce((sum,row) => sum + row.quantity * row.unitPrice, 0))
  assert.equal(result.dailySales.length, 14)
  assert.equal(result.products.length, 12)
  assert.ok(result.products.some(row => row.stock === 0))
})
