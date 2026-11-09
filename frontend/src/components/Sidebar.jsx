import React from 'react'
import {
  Package,
  TrendingUp,
  Bot,
  Layers,
  Store,
  Calendar,
  Sparkles,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react'

export default function Sidebar({ activeTab, setActiveTab, skuCount = 60 }) {
  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <Layers size={22} />
        </div>
        <div>
          <div className="sidebar-brand-title">InvOpt AI</div>
          <div className="sidebar-brand-tag">Supply Chain Enterprise</div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Workspace Modules</div>

        <button
          className={`sidebar-link ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          <Package size={18} />
          <span>Tối ưu Tồn kho & ROP</span>
          <span className="badge-count">Live</span>
        </button>

        <button
          className={`sidebar-link ${activeTab === 'forecasting' ? 'active' : ''}`}
          onClick={() => setActiveTab('forecasting')}
        >
          <TrendingUp size={18} />
          <span>Dự báo Nhu cầu M5</span>
          <span className="badge-count">13 Folds</span>
        </button>

        <button
          className={`sidebar-link ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          <Bot size={18} />
          <span>Trợ lý LLM Q&A</span>
          <span className="badge-count" style={{ color: '#a855f7', background: 'rgba(168, 85, 247, 0.15)' }}>
            Gemini
          </span>
        </button>

        <div className="nav-section-label">Hệ thống & Dữ liệu</div>
        <div className="meta-pill" style={{ marginBottom: 6 }}>
          <Store size={14} style={{ color: '#38bdf8' }} />
          <span>Siêu thị: <strong>CA_1 (California)</strong></span>
        </div>
        <div className="meta-pill" style={{ marginBottom: 6 }}>
          <Package size={14} style={{ color: '#10b981' }} />
          <span>Quy mô: <strong>{skuCount} SKUs đại diện</strong></span>
        </div>
        <div className="meta-pill">
          <Calendar size={14} style={{ color: '#f59e0b' }} />
          <span>Chu kỳ: <strong>28 ngày / Horizon</strong></span>
        </div>
      </nav>

      {/* Footer Info */}
      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', color: '#64748b' }}>
          <ShieldCheck size={14} style={{ color: '#10b981' }} />
          <span>Đề tài NCKH • ĐH Đông Á ST23D</span>
        </div>
      </div>
    </aside>
  )
}
