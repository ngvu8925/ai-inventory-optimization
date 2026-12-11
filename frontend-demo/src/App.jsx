import React, { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import ForecastingTab from './components/ForecastingTab'
import InventoryTab from './components/InventoryTab'
import ChatTab from './components/ChatTab'
import DashboardTab from './components/DashboardTab'
import ProductsTab from './components/ProductsTab'

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [productView, setProductView] = useState({})
  const navigate = (tab, options = {}) => {
    setProductView(options)
    setActiveTab(tab)
  }
  const isResearch = ['inventory', 'forecasting', 'chat'].includes(activeTab)
  const [isConnected, setIsConnected] = useState(false)
  const [skuCount, setSkuCount] = useState(null)

  // Kiểm tra tình trạng kết nối tới Backend API
  useEffect(() => {
    const checkBackend = () => {
      fetch('/demo/health')
        .then((res) => {
          if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
            setIsConnected(false)
            return
          }
          return res.json().then((data) => setIsConnected(data.status === 'healthy'))
        })
        .catch(() => setIsConnected(false))
    }

    checkBackend()
    const interval = setInterval(checkBackend, 10000)
    return () => clearInterval(interval)
  }, [])

  // Đếm số lượng SKU
  useEffect(() => {
    fetch('/demo/api/skus')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setSkuCount(data.length)
      })
      .catch(() => {})
  }, [])

  return (
    <div className="app-layout">
      <Sidebar activeTab={activeTab} setActiveTab={navigate} skuCount={skuCount} />

      <div className="main-wrapper">
        <Topbar activeTab={activeTab} isConnected={isConnected} />

        <main style={{ flex: 1 }}>
          {isResearch && <div className="research-notice"><span><strong>Không gian nghiên cứu M5</strong> · Kết quả ở đây sử dụng dữ liệu Walmart M5, không phải giao dịch cửa hàng demo.</span><button className="text-button" onClick={() => navigate('overview')}>Về cửa hàng</button></div>}
          {activeTab === 'overview' && <DashboardTab onNavigate={navigate} />}
          {activeTab === 'products' && <ProductsTab initialStatus={productView.status} initialProductId={productView.productId} onNavigate={navigate} />}
          {activeTab === 'inventory' && <InventoryTab />}
          {activeTab === 'forecasting' && <ForecastingTab />}
          {activeTab === 'chat' && <ChatTab />}
        </main>
      </div>
    </div>
  )
}
