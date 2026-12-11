/** Tổng hợp sổ bán hàng và nhập kho theo ngày chốt báo cáo. */
export function summarizeStore(products, transactions, asOf) {
  const history = transactions.filter(row => row.date <= asOf).sort((a, b) => a.date.localeCompare(b.date))
  const rows = products.map(product => ({ ...product, stock: product.openingStock, sold: 0, revenue: 0 }))
  const byId = new Map(rows.map(row => [row.id, row]))
  const days = new Map()
  let todayRevenue = 0
  for (const transaction of history) {
    const product = byId.get(transaction.productId)
    if (!product) throw new Error(`Không có sản phẩm ${transaction.productId}`)
    const { quantity, unitPrice, type, date } = transaction
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error('Giao dịch không hợp lệ')
    }
    if (type === 'sale') {
      product.stock -= quantity
      product.sold += quantity
      product.revenue += quantity * unitPrice
      const day = days.get(date) || { date, revenue: 0, units: 0 }
      day.revenue += quantity * unitPrice
      day.units += quantity
      days.set(date, day)
      if (date === asOf) todayRevenue += quantity * unitPrice
    } else if (type === 'receipt') {
      product.stock += quantity
    } else throw new Error('Loại giao dịch không hợp lệ')
    if (product.stock < 0) throw new Error(`Tồn kho âm: ${product.id}`)
  }
  return {
    products: rows,
    revenue: rows.reduce((sum, row) => sum + row.revenue, 0),
    todayRevenue,
    unitsSold: rows.reduce((sum, row) => sum + row.sold, 0),
    stockUnits: rows.reduce((sum, row) => sum + row.stock, 0),
    stockValue: rows.reduce((sum, row) => sum + row.stock * row.cost, 0),
    lowStockCount: rows.filter(row => row.stock <= row.minimumStock).length,
    dailySales: [...days.values()],
  }
}

const normalize = text => text.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

/** Tìm theo mã/tên và kết hợp các bộ lọc danh mục. */
export function filterProducts(products, query, category, status) {
  const needle = normalize(query.trim())
  return products.filter(product =>
    normalize(`${product.id} ${product.name}`).includes(needle)
    && (category === 'all' || product.category === category)
    && (status === 'all' || (status === 'low' && product.stock <= product.minimumStock)
      || (status === 'available' && product.stock > product.minimumStock)
      || (status === 'out' && product.stock === 0)),
  )
}

/** Lịch sử mới nhất của một mặt hàng. */
export function productHistory(transactions, productId) {
  return transactions.filter(row => row.productId === productId).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
}

export const currency = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
export const number = value => new Intl.NumberFormat('vi-VN').format(value)
export const shortDate = date => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(`${date}T12:00:00`))
export const stockStatus = product => product.stock === 0 ? 'Hết hàng' : product.stock <= product.minimumStock ? 'Sắp hết' : 'Còn hàng'
