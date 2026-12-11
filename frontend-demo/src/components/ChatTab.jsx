import React, { useState, useRef, useEffect } from 'react'
import {
  Send,
  Bot,
  User,
  BarChart3,
  CheckCheck,
  Wrench,
  AlertCircle,
  HelpCircle,
  Zap,
  TrendingUp,
  ShieldAlert,
  DollarSign,
} from 'lucide-react'

export default function ChatTab() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Chào bạn, bạn muốn tìm hiểu mặt hàng nào?\n\nTôi có thể tra cứu ngưỡng đặt hàng, tồn kho an toàn và giải thích kết quả dự báo, mô phỏng. Các số liệu được lấy từ hệ thống; nếu không có dữ liệu, tôi sẽ thông báo rõ.',
      toolsCalled: [],
      dataVerified: false,
      time: 'Vừa xong',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const handleSend = async (textToSend) => {
    const text = textToSend || input
    if (!text.trim() || loading) return

    const now = new Date()
    const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`

    const userMsg = {
      role: 'user',
      content: text,
      time: timeStr,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/demo/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      const data = await res.json()

      const assistantMsg = {
        role: 'assistant',
        content: data.reply,
        toolsCalled: data.tools_called || [],
        dataVerified: data.data_verified,
        time: timeStr,
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (err) {
      console.error('Lỗi gửi tin nhắn:', err)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Chưa kết nối được máy chủ. Vui lòng thử lại sau.',
          toolsCalled: [],
          dataVerified: false,
          time: timeStr,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const presets = [
    { icon: <Zap size={14} style={{ color: '#2563eb' }} />, text: 'Tính ROP và SS cho FOODS_1_084' },
    { icon: <TrendingUp size={14} style={{ color: '#15803d' }} />, text: 'Tồn kho FOODS_1_085 khi nhu cầu tăng đột biến' },
    { icon: <BarChart3 size={14} style={{ color: '#475569' }} />, text: 'So sánh mô hình LightGBM và Chronos' },
    { icon: <ShieldAlert size={14} style={{ color: '#be123c' }} />, text: 'Những mặt hàng nào có nguy cơ thiếu hàng cao nhất?' },
    { icon: <DollarSign size={14} style={{ color: '#a16207' }} />, text: 'Báo cáo chi phí mô phỏng các chính sách tồn kho' },
  ]

  const formatContent = (content) => {
    return content.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return (
          <h3 key={idx} style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0.65rem 0 0.35rem', color: '#2563eb' }}>
            {line.replace('### ', '')}
          </h3>
        )
      }
      if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
        return (
          <div key={idx} style={{ paddingLeft: '0.5rem', margin: '0.25rem 0', fontWeight: 600, color: '#1e293b' }}>
            {line}
          </div>
        )
      }
      if (line.startsWith('- ')) {
        return (
          <div key={idx} style={{ paddingLeft: '0.75rem', margin: '0.2rem 0', color: '#475569', fontSize: '0.88rem' }}>
            • {line.replace('- ', '')}
          </div>
        )
      }
      if (line.startsWith('|')) {
        return (
          <div key={idx} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#526175', margin: '0.15rem 0' }}>
            {line}
          </div>
        )
      }
      if (line.trim() === '') {
        return <div key={idx} style={{ height: '0.35rem' }}></div>
      }
      return <div key={idx}>{line}</div>
    })
  }

  return (
    <div className="page-container" style={{ paddingBottom: '1rem' }}>
      <div className="chat-shell">
        {/* Banner Header */}
        <div className="chat-banner">
          <div className="chat-banner-title">
            <div className="chat-banner-icon">
              <Bot size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1e293b', letterSpacing: '-0.02em' }}>
                Trợ lý tồn kho
              </div>
              <div style={{ fontSize: '0.78rem', color: '#526175' }}>
                Tra cứu dữ liệu và giải thích kết quả phân tích
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="tag-badge tag-emerald">
              <CheckCheck size={14} /> Hỏi đáp dữ liệu
            </span>

          </div>
        </div>

        {/* Message Stream */}
        <div className="chat-body-stream">
          {messages.map((msg, index) => {
            const isUser = msg.role === 'user'
            return (
              <div key={index} className={`chat-row ${isUser ? 'user-row' : 'assistant-row'}`}>
                <div className={`avatar-circle ${isUser ? 'user-avatar' : 'assistant-avatar'}`}>
                  {isUser ? <User size={18} /> : <Bot size={18} />}
                </div>

                <div className={`chat-card ${isUser ? 'user' : 'assistant'}`}>
                  <div className="meta-stamp">
                    <strong style={{ color: '#1d4ed8' }}>{isUser ? 'Bạn' : 'Trợ lý AI'}</strong>
                    <span>•</span>
                    <span>{msg.time}</span>
                    {msg.dataVerified && !isUser && (
                      <span className="tag-badge tag-emerald" style={{ padding: '0.1rem 0.4rem', fontSize: '0.68rem', marginLeft: 'auto' }}>
                        <CheckCheck size={12} /> Đã đối chiếu dữ liệu
                      </span>
                    )}
                  </div>

                  <div style={{ wordBreak: 'break-word' }}>
                    {formatContent(msg.content)}
                  </div>

                  {msg.toolsCalled && msg.toolsCalled.length > 0 && (
                    <div style={{ marginTop: '0.75rem', paddingTop: '0.6rem', borderTop: '1px solid #e5e9ef', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', color: '#526175', marginRight: 2 }}>Nguồn truy vấn:</span>
                      {msg.toolsCalled.map((tc, tIdx) => (
                        <span key={tIdx} className="tag-badge tag-sky" style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem', fontFamily: 'var(--font-mono)' }}>
                          <Wrench size={10} />
                          {tc.tool}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })}

          {loading && (
            <div className="chat-row assistant-row">
              <div className="avatar-circle assistant-avatar">
                <Bot size={18} />
              </div>
              <div className="chat-card assistant" style={{ color: '#526175', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span className="pulse-dot" style={{ background: '#2563eb' }}></span>
                <span>Đang tra cứu dữ liệu…</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="chat-suggestions-shelf">
          {presets.map((p, idx) => (
            <button
              key={idx}
              className="suggestion-pill"
              onClick={() => handleSend(p.text)}
              disabled={loading}
            >
              {p.icon}
              <span>{p.text}</span>
            </button>
          ))}
        </div>

        {/* Input Composer */}
        <div className="chat-composer">
          <input
            type="text"
            className="composer-input"
            aria-label="Câu hỏi cho trợ lý" placeholder="Nhập câu hỏi về tồn kho hoặc dự báo…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading}
          />
          <button
            className="composer-btn" aria-label="Gửi câu hỏi"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
          >
            <Send size={16} />
            <span>Gửi</span>
          </button>
        </div>
      </div>
    </div>
  )
}
