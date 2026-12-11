import React from 'react'
import { FlaskConical } from 'lucide-react'
import { stockStatus } from '../demo/store'

export function DemoNotice() {
  return <div className="demo-notice"><FlaskConical size={15} /><span><strong>Dữ liệu demo</strong> · Cửa hàng và giao dịch được dựng để trải nghiệm giao diện. Ngày chốt: 09/11/2026.</span></div>
}

export function StockBadge({ product }) {
  return <span className={`tag-badge ${product.stock === 0 ? 'tag-rose' : product.stock <= product.minimumStock ? 'tag-amber' : 'tag-emerald'}`}>{stockStatus(product)}</span>
}

export function ProductMark({ product }) {
  const categories = { 'Thực phẩm': ['food', 'TP'], 'Đồ uống': ['drink', 'ĐU'], 'Gia dụng': ['home', 'GD'], 'Chăm sóc cá nhân': ['care', 'CS'] }
  const [color, label] = categories[product.category] || ['home', 'SP']
  return <span className={`product-mark ${color}`} aria-hidden="true">{label}</span>
}
