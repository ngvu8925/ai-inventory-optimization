import React from 'react'
import { Package, TrendingUp, MessageSquare, Boxes, LayoutDashboard, ShoppingBasket, ChevronDown, Store } from 'lucide-react'
import { demoStore } from '../demo/data'

export default function Sidebar({ activeTab, setActiveTab, skuCount }) {
  const management = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'products', label: 'Sản phẩm', icon: ShoppingBasket },
  ]
  const research = [
    { id: 'forecasting', label: 'Dự báo nhu cầu', icon: TrendingUp },
    { id: 'inventory', label: 'Chính sách tồn kho', icon: Package },
    { id: 'chat', label: 'Trợ lý phân tích', icon: MessageSquare },
  ]
  const renderLink = ({ id, label, icon: Icon }) => <button key={id} className={`sidebar-link ${activeTab === id ? 'active' : ''}`} aria-current={activeTab === id ? 'page' : undefined} onClick={() => setActiveTab(id)}><Icon size={18} /><span>{label}</span></button>
  return <aside className="sidebar">
    <div className="sidebar-header"><div className="sidebar-logo"><Boxes size={21} /></div><div><div className="sidebar-brand-title">InvOpt</div><div className="sidebar-brand-tag">Quản lý cửa hàng</div></div></div>
    <div className="store-switch"><span className="store-switch-icon"><Store size={17} /></span><span><strong>{demoStore.storeName}</strong><small>Chi nhánh 01 · Demo</small></span><ChevronDown size={14} /></div>
    <nav className="sidebar-nav" aria-label="Điều hướng chính"><div className="nav-section-label">Cửa hàng</div>{management.map(renderLink)}<div className="nav-section-label">Phân tích & dự báo <span className="nav-source-tag">M5</span></div>{research.map(renderLink)}<div className="dataset-info"><strong>Nghiên cứu Walmart M5</strong><p>Cửa hàng CA_1 · California</p><p>{skuCount === null ? 'Máy chủ chưa cung cấp danh mục' : `${skuCount} mặt hàng nghiên cứu`}</p></div></nav>
    <div className="sidebar-footer">Đề tài nghiên cứu khoa học<br />Đại học Đông Á · ST23D</div>
  </aside>
}
