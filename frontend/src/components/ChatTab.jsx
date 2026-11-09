import React, { useState, useRef, useEffect } from 'react'
import {
  Send,
  Bot,
  User,
  Sparkles,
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
        'Xin chào! Tôi là Trợ lý AI Thông minh chuyên sâu về Dự báo Nhu cầu & Quản trị Tồn kho chuỗi cung ứng bán lẻ.\n\nMọi số liệu tôi trả lời đều được truy vấn trực tiếp từ các thuật toán và mô hình backend đã được kiểm nghiệm, tuyệt đối không suy đoán hay bịa số.\n\nBạn có thể hỏi tôi về các thông số đặt hàng ROP/SS cho từng SKU, so sánh độ chính xác của các mô hình dự báo hoặc phân tích kịch bản rủi ro thiếu hàng.',
      toolsCalled: [],
      dataVerified: true,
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
      const res = await fetch('/api/chat', {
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
          content: 'Không thể kết nối với Backend API. Vui lòng kiểm tra lại server FastAPI.',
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
    { icon: <Zap size={14} style={{ color: '#38bdf8' }} />, text: 'Tính ROP và SS cho FOODS_1_084' },
    { icon: <TrendingUp size={14} style={{ color: '#10b981' }} />, text: 'Tồn kho FOODS_1_085 khi nhu cầu tăng đột biến' },
    { icon: <Sparkles size={14} style={{ color: '#a855f7' }} />, text: 'So sánh mô hình LightGBM và Chronos' },
    { icon: <ShieldAlert size={14} style={{ color: '#f43f5e' }} />, text: 'Những mặt hàng nào có nguy cơ thiếu hàng cao nhất?' },
    { icon: <DollarSign size={14} style={{ color: '#f59e0b' }} />, text: 'Báo cáo chi phí mô phỏng các chính sách tồn kho' },
  ]

  const formatContent = (content) => {
    return content.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return (
          <h3 key={idx} style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0.65rem 0 0.35rem', color: '#38bdf8' }}>
            {line.replace('### ', '')}
          </h3>
        )
      }
      if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
        return (
          <div key={idx} style={{ paddingLeft: '0.5rem', margin: '0.25rem 0', fontWeight: 600, color: '#f8fafc' }}>
            {line}
          </div>
        )
      }
      if (line.startsWith('- ')) {
        return (
          <div key={idx} style={{ paddingLeft: '0.75rem', margin: '0.2rem 0', color: '#cbd5e1', fontSize: '0.88rem' }}>
            • {line.replace('- ', '')}
          </div>
        )
      }
      if (line.startsWith('|')) {
        return (
          <div key={idx} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#94a3b8', margin: '0.15rem 0' }}>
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
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc', letterSpacing: '-0.02em' }}>
                Inventory AI Copilot
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Bộ điều phối Function Calling đa tác vụ • Tuân thủ Luật 6 (Không bịa số)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="tag-badge tag-emerald">
              <CheckCheck size={14} /> Backend Tools Active
            </span>
            <span className="tag-badge tag-purple">
              <Sparkles size={14} /> Gemini Native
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
                    <strong style={{ color: isUser ? '#fff' : '#38bdf8' }}>{isUser ? 'Bạn' : 'Trợ lý AI'}</strong>
                    <span>•</span>
                    <span>{msg.time}</span>
                    {msg.dataVerified && !isUser && (
                      <span className="tag-badge tag-emerald" style={{ padding: '0.1rem 0.4rem', fontSize: '0.68rem', marginLeft: 'auto' }}>
                        <CheckCheck size={12} /> Xác thực Backend
                      </span>
                    )}
                  </div>

                  <div style={{ wordBreak: 'break-word' }}>
                    {formatContent(msg.content)}
                  </div>

                  {msg.toolsCalled && msg.toolsCalled.length > 0 && (
                    <div style={{ marginTop: '0.75rem', paddingTop: '0.6rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginRight: 2 }}>Tools thực thi:</span>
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
              <div className="chat-card assistant" style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span className="pulse-dot" style={{ background: '#38bdf8' }}></span>
                <span>Trợ lý đang truy vấn dữ liệu từ Backend Tools...</span>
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
            placeholder="Hỏi bất kỳ điều gì về tồn kho, ROP, SS hoặc so sánh mô hình..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading}
          />
          <button
            className="composer-btn"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
          >
            <Send size={16} />
            <span>Gửi câu hỏi</span>
          </button>
        </div>
      </div>
    </div>
  )
}
