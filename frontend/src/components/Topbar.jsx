import React from 'react'
import { Store, Presentation, FileText, ExternalLink } from 'lucide-react'

export default function Topbar({ activeTab, isConnected }) {
  const tabTitles = {
    overview: 'Tổng quan',
    products: 'Sản phẩm',
    inventory: 'Chính sách tồn kho',
    forecasting: 'Dự báo nhu cầu',
    chat: 'Trợ lý phân tích',
  }
  const isDemo = ['overview', 'products'].includes(activeTab)

  return (
    <header className="topbar">
      <div className="topbar-breadcrumbs">
        <span>{isDemo ? 'Cửa hàng' : 'Nghiên cứu M5'}</span>
        <span>/</span>
        <strong>{tabTitles[activeTab]}</strong>
      </div>

      <div className="topbar-actions">
        <a
          href="/slides"
          target="_blank"
          rel="noreferrer"
          className="tag-badge tag-sky"
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', padding: '0.3rem 0.65rem' }}
          title="Mở bộ 12 Slide thuyết trình ĐH Đông Á"
        >
          <Presentation size={13} />
          <span>Slide Báo Cáo</span>
          <ExternalLink size={10} />
        </a>

        <a
          href="/report"
          target="_blank"
          rel="noreferrer"
          className="tag-badge tag-purple"
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', padding: '0.3rem 0.65rem' }}
          title="Xem toàn văn Báo cáo NCKH ĐH Đông Á"
        >
          <FileText size={13} />
          <span>Báo Cáo NCKH</span>
          <ExternalLink size={10} />
        </a>

        <span className="topbar-store">
          <Store size={14} />
          An Nhiên Mart
        </span>

        {isDemo ? (
          <span className="tag-badge tag-amber">Bản demo</span>
        ) : (
          <div role="status" className={`status-badge ${isConnected ? '' : 'offline'}`}>
            <span className="pulse-dot" aria-hidden="true" />
            <span>{isConnected ? 'Đã kết nối M5' : 'Chưa kết nối máy chủ M5'}</span>
          </div>
        )}

        <span className="store-avatar" aria-label="Cửa hàng An Nhiên">AN</span>
      </div>
    </header>
  )
}
