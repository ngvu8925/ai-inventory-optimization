import React, { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import ForecastingTab from './components/ForecastingTab'
import InventoryTab from './components/InventoryTab'
import ChatTab from './components/ChatTab'

export default function App() {
  const [activeTab, setActiveTab] = useState('inventory')
  const [isConnected, setIsConnected] = useState(false)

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

  return (
    <div className="app-container">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} isConnected={isConnected} />

      <main className="main-content">
        {activeTab === 'inventory' && <InventoryTab />}
        {activeTab === 'forecasting' && <ForecastingTab />}
        {activeTab === 'chat' && <ChatTab />}
      </main>
    </div>
  )
}
