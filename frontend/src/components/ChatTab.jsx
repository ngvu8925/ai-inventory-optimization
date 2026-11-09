import React, { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Sparkles, CheckCheck, Wrench } from 'lucide-react'

export default function ChatTab() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Xin chào! Tôi là Trợ lý AI Thông minh chuyên sâu về Dự báo Nhu cầu & Tối ưu Tồn kho chuỗi cung ứng.\n\nBạn có thể hỏi tôi về thông số đặt hàng (ROP/SS), so sánh các mô hình dự báo hoặc phân tích rủi ro thiếu hàng.',
      toolsCalled: [],
      dataVerified: true,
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
  }, [messages])

  const handleSend = async (textToSend) => {
    const text = textToSend || input
    if (!text.trim() || loading) return

    const userMsg = { role: 'user', content: text }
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
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const presets = [
    'Tính ROP và SS cho FOODS_1_084',
    'Tồn kho FOODS_1_085 khi nhu cầu tăng đột biến',
    'So sánh mô hình LightGBM và Chronos',
    'Những mặt hàng nào có nguy cơ thiếu hàng cao nhất?',
    'Báo cáo chi phí mô phỏng các chính sách tồn kho',
  ]

  // Render text với hỗ trợ ngắt dòng và format markdown cơ bản
  const formatContent = (content) => {
    return content.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return <h3 key={idx} style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0.6rem 0 0.3rem', color: '#38bdf8' }}>{line.replace('### ', '')}</h3>
      }
      if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
        return <div key={idx} style={{ paddingLeft: '0.5rem', margin: '0.2rem 0', fontWeight: 500 }}>{line}</div>
      }
      if (line.startsWith('- ')) {
        return <div key={idx} style={{ paddingLeft: '0.75rem', margin: '0.15rem 0', color: '#cbd5e1' }}>• {line.replace('- ', '')}</div>
      }
      if (line.trim() === '') {
        return <div key={idx} style={{ height: '0.4rem' }}></div>
      }
      return <div key={idx}>{line}</div>
    })
  }

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Bot size={22} style={{ color: '#38bdf8' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Trợ lý Tồn kho & Dự báo Nhu cầu (LLM Assistant)</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Tuân thủ Luật 6: Số liệu 100% trích xuất từ Backend Tools, không bịa số
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.1)', padding: '0.25rem 0.6rem', borderRadius: '9999px' }}>
          <Sparkles size={14} />
          <span>Gemini / Deterministic Tools</span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-bubble ${msg.role}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', fontSize: '0.75rem', color: msg.role === 'user' ? '#0f172a' : '#94a3b8' }}>
              {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              <span style={{ fontWeight: 600 }}>{msg.role === 'user' ? 'Bạn' : 'Trợ lý AI'}</span>
              {msg.dataVerified && msg.role === 'assistant' && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: '#10b981', marginLeft: 4 }}>
                  <CheckCheck size={13} /> Số liệu xác thực
                </span>
              )}
            </div>

            <div style={{ wordBreak: 'break-word' }}>
              {formatContent(msg.content)}
            </div>

            {msg.toolsCalled && msg.toolsCalled.length > 0 && (
              <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {msg.toolsCalled.map((tc, tIdx) => (
                  <span key={tIdx} className="chat-tools-pill">
                    <Wrench size={11} />
                    Tool: {tc.tool}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant" style={{ color: '#94a3b8' }}>
            <span className="status-dot" style={{ display: 'inline-block', animation: 'pulse 1s infinite' }}></span> Trợ lý đang truy vấn dữ liệu từ backend...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Gợi ý câu hỏi nhanh */}
      <div className="chat-presets">
        {presets.map((p, idx) => (
          <button key={idx} className="preset-chip" onClick={() => handleSend(p)} disabled={loading}>
            {p}
          </button>
        ))}
      </div>

      {/* Thanh nhập tin nhắn */}
      <div className="chat-input-bar">
        <input
          type="text"
          className="chat-input"
          placeholder="Nhập câu hỏi (ví dụ: 'Cho tôi biết ROP và SS của FOODS_1_084')..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          disabled={loading}
        />
        <button className="chat-send-btn" onClick={() => handleSend()} disabled={loading || !input.trim()}>
          <Send size={16} />
          Gửi
        </button>
      </div>
    </div>
  )
}
