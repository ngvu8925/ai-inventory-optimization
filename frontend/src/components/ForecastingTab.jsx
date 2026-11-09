import React, { useEffect, useState } from 'react'
import createPlotlyComponent from 'react-plotly.js/factory'
import Plotly from 'plotly.js-dist-min'
import {
  TrendingUp,
  Award,
  BarChart3,
  CheckCircle2,
  Cpu,
  BrainCircuit,
  Binary,
  Layers,
  ArrowRight,
} from 'lucide-react'

const Plot = createPlotlyComponent(Plotly)

export default function ForecastingTab() {
  const [metrics, setMetrics] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/forecasting/comparison')
      .then((res) => res.json())
      .then((data) => {
        setMetrics(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Lỗi tải kết quả dự báo:', err)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="page-container">
        <div className="glass-card">Đang nạp dữ liệu so sánh mô hình...</div>
      </div>
    )
  }

  const modelNames = metrics.map((m) => m.model)
  const wapeValues = metrics.map((m) => (m.wape * 100).toFixed(2))
  const maeValues = metrics.map((m) => m.mae.toFixed(3))
  const maseValues = metrics.map((m) => m.mase.toFixed(3))
  const biasValues = metrics.map((m) => m.bias.toFixed(3))

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Đánh giá & So sánh Mô hình Dự báo</h2>
          <p className="page-subtitle">
            Kiểm chứng đa mô hình trên 60 SKUs Walmart M5 qua quy trình Rolling-Origin 13 Folds (Horizon 28 ngày).
          </p>
        </div>
      </div>

      {/* 3 Thẻ Kiến trúc Mô hình Đột phá */}
      <div className="grid-cols-3">
        <div className="kpi-tile" style={{ borderLeft: '4px solid #38bdf8' }}>
          <div className="kpi-top">
            <span className="kpi-title">Time-Series Foundation Model</span>
            <div className="kpi-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
              <BrainCircuit size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc', marginBottom: 4 }}>
            Amazon Chronos Zero-shot
          </div>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Kiến trúc Transformer tiền huấn luyện trên hàng tỷ điểm dữ liệu chuỗi thời gian, dự báo không cần huấn luyện lại.
          </p>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.4rem' }}>
            <span className="tag-badge tag-sky">Chronos-2</span>
            <span className="tag-badge tag-purple">Chronos-Bolt</span>
          </div>
        </div>

        <div className="kpi-tile" style={{ borderLeft: '4px solid #10b981' }}>
          <div className="kpi-top">
            <span className="kpi-title">Machine Learning Đa biến</span>
            <div className="kpi-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <Cpu size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc', marginBottom: 4 }}>
            LightGBM GBDT (25 Features)
          </div>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Tận dụng biến ngoại sinh biết trước: Giá bán niêm yết, lịch sự kiện văn hóa và tem phiếu thực phẩm SNAP California.
          </p>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.4rem' }}>
            <span className="tag-badge tag-emerald">WAPE 64.76%</span>
            <span className="tag-badge tag-sky">Bias -0.14</span>
          </div>
        </div>

        <div className="kpi-tile" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div className="kpi-top">
            <span className="kpi-title">Mô hình Cơ sở Chuẩn mực</span>
            <div className="kpi-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <Binary size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc', marginBottom: 4 }}>
            Statistical Baselines
          </div>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Đối chứng khoa học chuẩn: Moving Average 28 ngày, Seasonal Naive (chu kỳ tuần lag-7) và Naive ngày trước origin.
          </p>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.4rem' }}>
            <span className="tag-badge tag-amber">Moving Avg</span>
            <span className="tag-badge tag-rose">Seasonal Naive</span>
          </div>
        </div>
      </div>

      {/* Grid 2 Cột: Bảng Điểm Leaderboard & Biểu đồ Plotly */}
      <div className="grid-cols-2">
        {/* Bảng Xếp hạng Mô hình */}
        <div className="glass-card">
          <div className="card-header-row">
            <div>
              <div className="card-heading">
                <Award size={18} style={{ color: '#f59e0b' }} />
                <span>Bảng Tổng hợp Chỉ số Sai số (Leaderboard)</span>
              </div>
              <p className="card-description">
                Đánh giá trên tổng số 21,840 quan sát (60 SKUs × 13 Folds × 28 ngày)
              </p>
            </div>
            <span className="tag-badge tag-emerald">Verified</span>
          </div>

          <div className="modern-table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Thứ hạng / Mô hình</th>
                  <th>WAPE</th>
                  <th>MASE</th>
                  <th>MAE</th>
                  <th>RMSE</th>
                  <th>Bias</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((row, idx) => (
                  <tr key={row.model}>
                    <td style={{ fontWeight: 700 }}>
                      {idx === 0 && <span style={{ color: '#f59e0b', marginRight: 6 }}>🥇</span>}
                      {idx === 1 && <span style={{ color: '#94a3b8', marginRight: 6 }}>🥈</span>}
                      {idx === 2 && <span style={{ color: '#d97706', marginRight: 6 }}>🥉</span>}
                      {row.model}
                    </td>
                    <td>
                      <span className={`tag-badge ${row.wape < 0.7 ? 'tag-emerald' : row.wape < 0.8 ? 'tag-sky' : 'tag-amber'}`}>
                        {(row.wape * 100).toFixed(2)}%
                      </span>
                    </td>
                    <td>{row.mase.toFixed(3)}</td>
                    <td>{row.mae.toFixed(3)}</td>
                    <td>{row.rmse.toFixed(3)}</td>
                    <td style={{ color: row.bias < 0 ? '#f43f5e' : '#38bdf8', fontWeight: 600 }}>
                      {row.bias.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Biểu đồ Plotly So sánh WAPE & MAE */}
        <div className="glass-card">
          <div className="card-header-row">
            <div>
              <div className="card-heading">
                <BarChart3 size={18} style={{ color: '#38bdf8' }} />
                <span>Biểu đồ Trực quan Sai số Mô hình</span>
              </div>
              <p className="card-description">
                So sánh song song sai số tương đối WAPE (%) và sai số tuyệt đối MAE
              </p>
            </div>
          </div>

          <div style={{ background: '#0a0f1d', borderRadius: '12px', padding: '0.75rem', border: '1px solid rgba(255,255,255,0.06)' }}>
            <Plot
              data={[
                {
                  x: modelNames,
                  y: wapeValues,
                  name: 'WAPE (%)',
                  type: 'bar',
                  marker: { color: '#38bdf8' },
                },
                {
                  x: modelNames,
                  y: maeValues,
                  name: 'MAE (đơn vị)',
                  type: 'bar',
                  marker: { color: '#818cf8' },
                },
              ]}
              layout={{
                barmode: 'group',
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                margin: { l: 40, r: 20, t: 20, b: 65 },
                font: { color: '#94a3b8', family: 'Plus Jakarta Sans, sans-serif', size: 11 },
                xaxis: { tickangle: -20, gridcolor: 'rgba(255,255,255,0.05)' },
                yaxis: { gridcolor: 'rgba(255,255,255,0.05)' },
                legend: { orientation: 'h', y: 1.15, x: 0.1 },
                autosize: true,
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '320px' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>
      </div>

      {/* Card Quy tắc Khoa học Nghiêm ngặt (Theo AGENTS.md) */}
      <div className="glass-card" style={{ background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.4), rgba(15, 23, 42, 0.6))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <CheckCircle2 size={20} style={{ color: '#10b981' }} />
          <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Nguyên tắc Khoa học & Cam kết Không Rò rỉ Dữ liệu</h4>
        </div>
        <div className="grid-cols-3" style={{ gap: '1.25rem' }}>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.6 }}>
            <strong style={{ color: '#f8fafc' }}>1. Phân chia theo Thời gian:</strong> 13 chu kỳ rolling-origin nối tiếp nhau, tuyệt đối không dùng shuffle hay random-split.
          </div>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.6 }}>
            <strong style={{ color: '#f8fafc' }}>2. Không rò rỉ tương lai:</strong> Toàn bộ đặc trưng (lag, rolling-mean) đều được dịch chuyển (`shift`) trước khi trích xuất.
          </div>
          <div style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.6 }}>
            <strong style={{ color: '#f8fafc' }}>3. Không dùng MAPE:</strong> Tránh lỗi chia cho 0 do đặc thù nhiều ngày có doanh số bán bằng 0 ở sản phẩm bán lẻ.
          </div>
        </div>
      </div>
    </div>
  )
}
