import React, { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import ForecastingTab from './components/ForecastingTab'
import InventoryTab from './components/InventoryTab'
import ChatTab from './components/ChatTab'

export default function App() {
  const [activeTab, setActiveTab] = useState('inventory')
  const [isConnected, setIsConnected] = useState(false)
  const [skuCount, setSkuCount] = useState(60)

  // Kiểm tra tình trạng kết nối tới Backend API
  useEffect(() => {
    const checkBackend = () => {
      fetch('/health')
        .then((res) => {
          if (res.ok) setIsConnected(true)
          else setIsConnected(false)
        })
        .catch(() => setIsConnected(false))
    }

    checkBackend()
    const interval = setInterval(checkBackend, 10000)
    return () => clearInterval(interval)
  }, [])

  // Đếm số lượng SKU
  useEffect(() => {
    fetch('/api/skus')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setSkuCount(data.length)
      })
      .catch(() => {})
  }, [])

  return (
    <div className="app-layout">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} skuCount={skuCount} />

      <div className="main-wrapper">
        <Topbar activeTab={activeTab} isConnected={isConnected} />

        <main style={{ flex: 1 }}>
          {activeTab === 'inventory' && <InventoryTab />}
          {activeTab === 'forecasting' && <ForecastingTab />}
          {activeTab === 'chat' && <ChatTab />}
        </main>
      </div>
    </div>
  )
}
