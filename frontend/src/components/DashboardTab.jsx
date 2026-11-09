import React, { useState } from 'react'
import createPlotlyComponent from 'react-plotly.js/factory'
import Plotly from 'plotly.js-dist-min'
import { ArrowRight, ArrowUpRight, Wallet, Package, ShoppingBag, TriangleAlert, TrendingUp, MessageSquare, SlidersHorizontal } from 'lucide-react'
import { demoStore, demoSummary } from '../demo/data'
import { currency, number, shortDate } from '../demo/store'
import { DemoNotice, ProductMark, StockBadge } from './StoreUi'

const Plot = createPlotlyComponent(Plotly)

export default function DashboardTab({ onNavigate }) {
  const [period, setPeriod] = useState(14)
  const days = demoSummary.dailySales.slice(-period)
  const revenue = days.reduce((sum, day) => sum + day.revenue, 0)
  const units = days.reduce((sum, day) => sum + day.units, 0)
  const lowStock = demoSummary.products.filter(product => product.stock <= product.minimumStock)
  const topProducts = [...demoSummary.products].sort((a, b) => b.sold - a.sold).slice(0, 5)
  const latest = [...demoStore.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5)
  const stats = [
    { label: 'Doanh thu bán hàng', value: currency(revenue), note: `Trong ${period} ngày đã chọn`, icon: Wallet, color: 'blue' },
    { label: 'Sản phẩm bán ra', value: number(units), unit: 'đơn vị', note: `Từ ${demoStore.products.length} mặt hàng trong danh mục`, icon: ShoppingBag, color: 'green' },
    { label: 'Tồn kho hiện tại', value: number(demoSummary.stockUnits), unit: 'đơn vị', note: `Giá trị theo giá vốn: ${currency(demoSummary.stockValue)}`, icon: Package, color: 'slate' },
    { label: 'Mặt hàng cần chú ý', value: number(lowStock.length), unit: 'mặt hàng', note: 'Tồn kho chạm mức tối thiểu hoặc đã hết', icon: TriangleAlert, color: 'orange' },
  ]

  return <div className="page-container store-page">
    <DemoNotice />
    <div className="store-page-heading">
      <div><div className="eyebrow">AN NHIÊN MART / CHI NHÁNH 01</div><h1 className="page-title">Tổng quan cửa hàng</h1><p className="page-subtitle">Theo dõi bán hàng, kiểm soát tồn kho và chủ động kế hoạch nhập hàng.</p></div>
      <button className="store-button primary" onClick={() => onNavigate('products')}>Xem sản phẩm <ArrowRight size={16} /></button>
    </div>
    <div className="report-toolbar">
      <div><span className="report-label">Kỳ báo cáo</span><strong>{shortDate(days[0].date)} – {shortDate(demoStore.asOf)}/2026</strong></div>
      <div className="pill-group" aria-label="Kỳ báo cáo">{[7, 14].map(value => <button key={value} className={`pill-btn ${period === value ? 'active' : ''}`} aria-pressed={period === value} onClick={() => setPeriod(value)}>{value} ngày</button>)}</div>
    </div>
    <div className="kpi-grid store-kpis">{stats.map(({label, value, unit, note, icon: Icon, color}) => <div className="kpi-tile" key={label}><div className="kpi-top"><span className="kpi-title">{label}</span><span className={`store-stat-icon ${color}`}><Icon size={18} /></span></div><div className="store-stat-value">{value}{unit && <span>{unit}</span>}</div><div className="store-stat-note">{note}</div></div>)}</div>
    <div className="store-main-grid">
      <section className="glass-card sales-card"><div className="card-header-row"><div><h2 className="card-heading">Doanh thu bán hàng</h2><p className="card-description">Tổng tiền hàng đã bán theo ngày · Đơn vị: VNĐ</p></div><span className="chart-key"><i />Doanh thu</span></div>
        <Plot data={[{x: days.map(day => day.date), y: days.map(day => day.revenue), type: 'scatter', mode: 'lines+markers', fill: 'tozeroy', fillcolor: 'rgba(37,99,235,0.06)', line: {color: '#2563eb', width: 2.5, shape: 'linear'}, marker: {size: 5, color: '#2563eb'}, hovertemplate: '%{x|%d/%m}<br>%{y:,.0f} đ<extra></extra>'}]}
          layout={{autosize: true, paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', margin: {l: 56, r: 16, t: 16, b: 35}, font: {family: 'Arial, sans-serif', size: 11, color: '#64748b'}, xaxis: {type: 'date', tickformat: '%d/%m', showgrid: false, zeroline: false, fixedrange: true}, yaxis: {gridcolor: '#edf1f5', zeroline: false, rangemode: 'tozero', fixedrange: true}, showlegend: false}}
          config={{displayModeBar: false, responsive: true}} useResizeHandler style={{width: '100%', height: 270}} />
        <div className="chart-footer"><span>Doanh thu hôm nay <strong>{currency(demoSummary.todayRevenue)}</strong></span><span>Ngày chốt <strong>{shortDate(demoStore.asOf)}/2026</strong></span></div>
      </section>
      <section className="glass-card"><div className="card-header-row"><div><h2 className="card-heading">Bán chạy trong kỳ demo</h2><p className="card-description">Theo số đơn vị bán ra trong toàn bộ 14 ngày</p></div></div><div className="bestsellers">{topProducts.map((product, index) => <button className="bestseller-row" key={product.id} onClick={() => onNavigate('products', {productId: product.id})}><span className="rank-number">{index + 1}</span><ProductMark product={product} /><span className="product-copy"><strong>{product.name}</strong><small>{product.unit}</small></span><span className="bestseller-value">{number(product.sold)}<small>đã bán</small></span></button>)}</div></section>
    </div>
    <div className="store-main-grid">
      <section className="glass-card"><div className="card-header-row"><div><h2 className="card-heading"><span className="attention-dot" />Cần kiểm tra tồn kho <span className="count-label">{lowStock.length}</span></h2><p className="card-description">So với mức tồn tối thiểu được cấu hình cho từng mặt hàng.</p></div><button className="text-button" onClick={() => onNavigate('products', {status: 'low'})}>Xem tất cả <ArrowRight size={14} /></button></div><div className="modern-table-container"><table className="modern-table"><thead><tr><th>Sản phẩm</th><th>Tồn / tối thiểu</th><th>Trạng thái</th><th><span className="sr-only">Chi tiết</span></th></tr></thead><tbody>{lowStock.map(product => <tr key={product.id}><td><div className="product-cell"><ProductMark product={product} /><span><button className="product-name-button" onClick={() => onNavigate('products', {productId: product.id})}>{product.name}</button><small>{product.id} · {product.unit}</small></span></div></td><td><strong>{product.stock}</strong><span className="muted"> / {product.minimumStock}</span></td><td><StockBadge product={product} /></td><td><button className="icon-button" aria-label={`Chi tiết ${product.name}`} onClick={() => onNavigate('products', {productId: product.id})}><ArrowUpRight size={16} /></button></td></tr>)}</tbody></table></div></section>
      <section className="glass-card"><div className="card-header-row"><div><h2 className="card-heading">Giao dịch gần đây</h2><p className="card-description">Nhập kho và lượng bán tổng hợp theo ngày · Chỉ xem</p></div></div><div className="transaction-list">{latest.map(transaction => {const product = demoSummary.products.find(row => row.id === transaction.productId); return <div className="transaction-row" key={transaction.id}><span className={`transaction-icon ${transaction.type === 'receipt' ? 'receipt' : ''}`}><Package size={16} /></span><span className="product-copy"><strong>{product.name}</strong><small>{transaction.type === 'receipt' ? 'Nhập kho' : 'Bán hàng'} · {transaction.id} · {shortDate(transaction.date)}</small></span><strong className={transaction.type === 'receipt' ? 'receipt-value' : ''}>{transaction.type === 'receipt' ? '+' : '−'}{transaction.quantity}</strong></div>})}</div></section>
    </div>
    <section className="analysis-section"><div><h2 className="card-heading">Lập kế hoạch bằng dữ liệu</h2><p className="card-description">Khám phá các mô-đun nghiên cứu trên bộ dữ liệu Walmart M5, độc lập với cửa hàng demo.</p></div><div className="analysis-links">{[
      {id:'forecasting', title:'Dự báo nhu cầu', text:'So sánh kết quả giữa các mô hình', icon:TrendingUp},
      {id:'inventory', title:'Chính sách tồn kho', text:'Xem ROP, tồn an toàn và mô phỏng', icon:SlidersHorizontal},
      {id:'chat', title:'Trợ lý phân tích', text:'Hỏi đáp kết quả từ hệ thống M5', icon:MessageSquare},
    ].map(({id,title,text,icon:Icon}) => <button className="analysis-link" key={id} onClick={() => onNavigate(id)}><Icon size={20} /><span><strong>{title}</strong><small>{text}</small></span><ArrowUpRight size={16} /></button>)}</div></section>
  </div>
}
