import React from 'react'
import { Boxes, TrendingUp, Package, MessageSquareText, ShieldCheck } from 'lucide-react'

export default function Navbar({ activeTab, setActiveTab, isConnected }) {
  return (
    <header className="navbar">
      <div className="nav-brand">
        <Boxes className="nav-logo-icon" size={28} />
        <div>
          <h1 className="nav-title">AI Inventory Optimization</h1>
          <div className="nav-subtitle">Hệ thống Dự báo & Tối ưu Tồn kho • Đề tài NCKH ĐH Đông Á</div>
        </div>
      </div>

      <nav className="nav-tabs">
        <button
          className={`nav-tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          <Package size={16} />
          Tối ưu Tồn kho
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'forecasting' ? 'active' : ''}`}
          onClick={() => setActiveTab('forecasting')}
        >
          <TrendingUp size={16} />
          Dự báo Nhu cầu
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          <MessageSquareText size={16} />
          Trợ lý LLM
        </button>
      </nav>

      <div className={`nav-status ${isConnected ? '' : 'offline'}`}>
        <span className="status-dot"></span>
        <span>{isConnected ? 'Backend Sẵn sàng' : 'Mất kết nối API'}</span>
      </div>
    </header>
  )
}
