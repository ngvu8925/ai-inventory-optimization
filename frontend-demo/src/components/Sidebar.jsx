import React from 'react'
import {
  Package,
  TrendingUp,
  MessageSquare,
  Boxes,
  LayoutDashboard,
  ShoppingBasket,
  ChevronDown,
  Store,
  Presentation,
  FileText,
  Download,
  ExternalLink,
} from 'lucide-react'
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

  const renderLink = ({ id, label, icon: Icon }) => (
    <button
      key={id}
      className={`sidebar-link ${activeTab === id ? 'active' : ''}`}
      aria-current={activeTab === id ? 'page' : undefined}
      onClick={() => setActiveTab(id)}
    >
      <Icon size={18} />
      <span>{label}</span>
    </button>
  )

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <Boxes size={21} />
        </div>
        <div>
          <div className="sidebar-brand-title">InvOpt</div>
          <div className="sidebar-brand-tag">Quản lý cửa hàng</div>
        </div>
      </div>

      <div className="store-switch">
        <span className="store-switch-icon">
          <Store size={17} />
        </span>
        <span>
          <strong>{demoStore.storeName}</strong>
          <small>Chi nhánh 01 · Demo</small>
        </span>
        <ChevronDown size={14} />
      </div>

      <nav className="sidebar-nav" aria-label="Điều hướng chính">
        <div className="nav-section-label">Cửa hàng</div>
        {management.map(renderLink)}

        <div className="nav-section-label">
          Phân tích & dự báo <span className="nav-source-tag">M5</span>
        </div>
        {research.map(renderLink)}

        <div className="nav-section-label">Hồ sơ Báo cáo ĐH Đông Á</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', padding: '0 0.25rem' }}>
          <a
            href="/slides"
            target="_blank"
            rel="noreferrer"
            className="sidebar-link"
            style={{ textDecoration: 'none', color: '#38bdf8' }}
          >
            <Presentation size={18} />
            <span>Slide Trình Chiếu</span>
            <ExternalLink size={12} style={{ marginLeft: 'auto' }} />
          </a>

          <a
            href="/report"
            target="_blank"
            rel="noreferrer"
            className="sidebar-link"
            style={{ textDecoration: 'none', color: '#a855f7' }}
          >
            <FileText size={18} />
            <span>Toàn Văn Báo Cáo</span>
            <ExternalLink size={12} style={{ marginLeft: 'auto' }} />
          </a>

          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.2rem' }}>
            <a
              href="/download/docx"
              download
              className="meta-pill"
              style={{ textDecoration: 'none', color: '#10b981', flex: 1, justifyContent: 'center', fontSize: '0.72rem' }}
              title="Tải về file Word Báo Cáo"
            >
              <Download size={11} />
              <span>Tải Word</span>
            </a>
            <a
              href="/download/pptx"
              download
              className="meta-pill"
              style={{ textDecoration: 'none', color: '#f59e0b', flex: 1, justifyContent: 'center', fontSize: '0.72rem' }}
              title="Tải về file PowerPoint Slide"
            >
              <Download size={11} />
              <span>Tải PPTX</span>
            </a>
          </div>
        </div>

        <div className="dataset-info" style={{ marginTop: '0.75rem' }}>
          <strong>Nghiên cứu Walmart M5</strong>
          <p>Cửa hàng CA_1 · California</p>
          <p>{skuCount === null ? 'Máy chủ chưa cung cấp danh mục' : `${skuCount} mặt hàng nghiên cứu`}</p>
        </div>
      </nav>

      <div className="sidebar-footer">
        Đề tài nghiên cứu khoa học
        <br />
        Đại học Đông Á · ST23D
      </div>
    </aside>
  )
}
