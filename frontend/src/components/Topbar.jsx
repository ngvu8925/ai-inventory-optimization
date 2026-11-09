import React from 'react'
import { CheckCircle2, AlertTriangle, ExternalLink, Activity } from 'lucide-react'

export default function Topbar({ activeTab, isConnected }) {
  const tabTitles = {
    inventory: 'Tối ưu Tồn kho & Mô phỏng Vận hành Chuỗi cung ứng',
    forecasting: 'Báo cáo Kiểm thử Dự báo Chuỗi thời gian (Rolling-Origin 13 Folds)',
    chat: 'Trợ lý Trí tuệ Nhân tạo Phân tích Kho & Q&A Tự nhiên',
  }

  return (
    <header className="topbar">
      <div className="topbar-breadcrumbs">
        <span>InvOpt Platform</span>
        <span>/</span>
        <strong>{tabTitles[activeTab]}</strong>
      </div>

      <div className="topbar-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#94a3b8' }}>
          <Activity size={14} style={{ color: '#38bdf8' }} />
          <span>Mục tiêu SL: <strong style={{ color: '#f8fafc' }}>95%</strong> (z ≈ 1.645)</span>
        </div>

        <a
          href="/docs"
          target="_blank"
          rel="noreferrer"
          className="meta-pill"
          style={{ textDecoration: 'none', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.3)' }}
        >
          <span>Swagger API</span>
          <ExternalLink size={12} />
        </a>

        <div className={`status-badge ${isConnected ? '' : 'offline'}`}>
          <span className="pulse-dot"></span>
          <span>{isConnected ? 'Backend Online' : 'Mất kết nối'}</span>
        </div>
      </div>
    </header>
  )
}
