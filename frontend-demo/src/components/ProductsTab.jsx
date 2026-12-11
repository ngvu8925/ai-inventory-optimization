import React, { useEffect, useRef, useState } from 'react'
import { Search, X, ArrowUpRight, Package, Info, ChevronRight } from 'lucide-react'
import { demoStore, demoSummary } from '../demo/data'
import { currency, number, filterProducts, productHistory, shortDate } from '../demo/store'
import { DemoNotice, ProductMark, StockBadge } from './StoreUi'

function ProductDetail({ product, onClose, onNavigate }) {
  const closeRef = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const handleKey = event => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') {
        const focusable = closeRef.current?.closest('[role="dialog"]')?.querySelectorAll('button, [href], input, select, [tabindex="0"]')
        if (!focusable?.length) return
        const first = focusable[0], last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', handleKey); previous?.focus() }
  }, [onClose])
  const history = productHistory(demoStore.transactions, product.id)
  return <div className="detail-backdrop" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="product-detail-title" className="product-drawer" onClick={event => event.stopPropagation()}>
      <div className="drawer-header"><span>Chi tiết sản phẩm</span><button ref={closeRef} className="icon-button" aria-label="Đóng chi tiết" onClick={onClose}><X size={20} /></button></div>
      <div className="drawer-content"><div className="detail-product-title"><ProductMark product={product} /><div><p className="eyebrow">{product.id} · {product.category}</p><h2 id="product-detail-title">{product.name}</h2><p className="muted">{product.unit}</p></div></div>
        <StockBadge product={product} />
        <div className="detail-stock-grid"><div><span>Tồn hiện tại</span><strong>{number(product.stock)}</strong></div><div><span>Mức tồn tối thiểu</span><strong>{number(product.minimumStock)}</strong></div><div><span>Đã bán trong kỳ</span><strong>{number(product.sold)}</strong></div></div>
        <dl className="product-facts"><div><dt>Giá bán</dt><dd>{currency(product.price)}</dd></div><div><dt>Giá vốn</dt><dd>{currency(product.cost)}</dd></div><div><dt>Nhóm hàng</dt><dd>{product.group}</dd></div><div><dt>Nhà cung cấp mẫu</dt><dd>{product.supplier}</dd></div><div><dt>Tồn đầu kỳ</dt><dd>{product.openingStock} đơn vị</dd></div></dl>
        <section className="detail-analysis"><h3><Info size={16} />Dự báo & đề xuất nhập hàng</h3><p>Chưa có dữ liệu dự báo cho sản phẩm demo này. Mức tồn tối thiểu là giá trị minh họa được cấu hình, không phải ROP do mô hình tính.</p><button className="text-button" onClick={() => onNavigate('forecasting')}>Khám phá kết quả dự báo M5 <ArrowUpRight size={14} /></button></section>
        <div className="card-header-row"><h3 className="card-heading">Lịch sử nhập – bán</h3><span className="muted">{history.length} giao dịch</span></div>
        <div className="modern-table-container"><table className="modern-table"><thead><tr><th>Ngày</th><th>Loại</th><th>Số lượng</th><th>Thành tiền</th></tr></thead><tbody>{history.map(row => <tr key={row.id}><td>{shortDate(row.date)}</td><td><span className={`tag-badge ${row.type === 'receipt' ? 'tag-sky' : 'tag-purple'}`}>{row.type === 'receipt' ? 'Nhập kho' : 'Bán hàng'}</span></td><td>{row.type === 'receipt' ? '+' : '−'}{row.quantity}</td><td>{currency(row.quantity * row.unitPrice)}</td></tr>)}</tbody></table></div>
      </div>
    </section>
  </div>
}

export default function ProductsTab({ initialStatus = 'all', initialProductId = null, onNavigate }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState(initialStatus)
  const [selectedId, setSelectedId] = useState(initialProductId)
  const categories = [...new Set(demoStore.products.map(product => product.category))]
  const rows = filterProducts(demoSummary.products, query, category, status)
  const selected = demoSummary.products.find(product => product.id === selectedId)
  const onClose = React.useCallback(() => setSelectedId(null), [])

  return <div className="page-container store-page">
    <DemoNotice />
    <div className="store-page-heading"><div><div className="eyebrow">DANH MỤC CỬA HÀNG</div><h1 className="page-title">Sản phẩm</h1><p className="page-subtitle">Quản lý danh mục và theo dõi tồn kho của từng mặt hàng.</p></div><span className="catalog-count"><Package size={16} />{demoStore.products.length} sản phẩm</span></div>
    <div className="catalog-overview"><span>Tổng tồn <strong>{number(demoSummary.stockUnits)} đơn vị</strong></span><span>Giá trị theo giá vốn <strong>{currency(demoSummary.stockValue)}</strong></span><span>Cần chú ý <strong>{demoSummary.lowStockCount} mặt hàng</strong></span></div>
    <section className="glass-card catalog-card">
      <div className="catalog-toolbar"><div className="catalog-search"><Search size={17} /><input aria-label="Tìm sản phẩm" placeholder="Tìm theo tên hoặc mã sản phẩm…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button className="icon-button" aria-label="Xóa tìm kiếm" onClick={() => setQuery('')}><X size={14} /></button>}</div><select className="modern-select" aria-label="Lọc ngành hàng" value={category} onChange={event => setCategory(event.target.value)}><option value="all">Tất cả ngành hàng</option>{categories.map(value => <option key={value}>{value}</option>)}</select><select className="modern-select" aria-label="Lọc trạng thái tồn kho" value={status} onChange={event => setStatus(event.target.value)}><option value="all">Tất cả trạng thái</option><option value="available">Còn hàng</option><option value="low">Cần chú ý</option><option value="out">Hết hàng</option></select></div>
      <div className="modern-table-container"><table className="modern-table catalog-table"><thead><tr><th>Sản phẩm</th><th>Ngành hàng</th><th>Giá bán</th><th>Tồn kho</th><th>Đã bán trong kỳ</th><th>Trạng thái</th><th><span className="sr-only">Chi tiết</span></th></tr></thead><tbody>{rows.map(product => <tr key={product.id}><td><div className="product-cell"><ProductMark product={product} /><span><button className="product-name-button" onClick={() => setSelectedId(product.id)}>{product.name}</button><small>{product.id} · {product.unit}</small></span></div></td><td>{product.category}</td><td>{currency(product.price)}</td><td><strong>{product.stock}</strong></td><td>{product.sold}</td><td><StockBadge product={product} /></td><td><button className="icon-button" aria-label={`Chi tiết ${product.name}`} onClick={() => setSelectedId(product.id)}><ChevronRight size={16} /></button></td></tr>)}</tbody></table></div>
      {rows.length === 0 && <div className="catalog-empty"><Search size={28} /><h3>Không tìm thấy sản phẩm</h3><p>Thử tên khác hoặc bỏ các bộ lọc đang chọn.</p><button className="store-button" onClick={() => {setQuery(''); setCategory('all'); setStatus('all')}}>Đặt lại bộ lọc</button></div>}
      <div className="catalog-footer" role="status"><span>Hiển thị {rows.length} / {demoStore.products.length} sản phẩm</span><span>Tồn kho chốt ngày {shortDate(demoStore.asOf)}/2026</span></div>
    </section>
    <p className="store-footnote">Dữ liệu minh họa · Giao dịch bán hàng được tổng hợp theo ngày. Danh mục hiện ở chế độ xem, chưa kết nối hệ thống bán hàng.</p>
    {selected && <ProductDetail product={selected} onClose={onClose} onNavigate={onNavigate} />}
  </div>
}
