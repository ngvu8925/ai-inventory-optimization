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
    fetch('/demo/api/forecasting/comparison')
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
          <h2 className="page-title">Dự báo nhu cầu</h2>
          <p className="page-subtitle">
            So sánh sai số dự báo giữa các mô hình trên cùng dữ liệu và kỳ đánh giá.
          </p>
        </div>
      </div>

      {/* 3 Thẻ Kiến trúc Mô hình Đột phá */}
      <div className="grid-cols-3">
        <div className="kpi-tile" style={{ borderLeft: '4px solid #2563eb' }}>
          <div className="kpi-top">
            <span className="kpi-title">Mô hình nền tảng</span>
            <div className="kpi-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#2563eb' }}>
              <BrainCircuit size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1e293b', marginBottom: 4 }}>
            Chronos
          </div>
          <p style={{ fontSize: '0.8rem', color: '#526175', lineHeight: 1.5 }}>
            Dự báo zero-shot bằng mô hình đã huấn luyện sẵn, không tinh chỉnh trên dữ liệu nghiên cứu.
          </p>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.4rem' }}>
            <span className="tag-badge tag-sky">Chronos-2</span>
            <span className="tag-badge tag-purple">Chronos-Bolt</span>
          </div>
        </div>

        <div className="kpi-tile" style={{ borderLeft: '4px solid #15803d' }}>
          <div className="kpi-top">
            <span className="kpi-title">Học máy</span>
            <div className="kpi-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#15803d' }}>
              <Cpu size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1e293b', marginBottom: 4 }}>
            LightGBM
          </div>
          <p style={{ fontSize: '0.8rem', color: '#526175', lineHeight: 1.5 }}>
            Tận dụng biến ngoại sinh biết trước: Giá bán niêm yết, lịch sự kiện văn hóa và tem phiếu thực phẩm SNAP California.
          </p>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.4rem' }}>
            <span className="tag-badge tag-emerald">Đặc trưng lịch sử</span>
            <span className="tag-badge tag-sky">Biến ngoại sinh</span>
          </div>
        </div>

        <div className="kpi-tile" style={{ borderLeft: '4px solid #a16207' }}>
          <div className="kpi-top">
            <span className="kpi-title">Mô hình cơ sở</span>
            <div className="kpi-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#a16207' }}>
              <Binary size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1e293b', marginBottom: 4 }}>
            Các phương pháp đối chứng
          </div>
          <p style={{ fontSize: '0.8rem', color: '#526175', lineHeight: 1.5 }}>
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
                <Award size={18} style={{ color: '#a16207' }} />
                <span>Kết quả đánh giá</span>
              </div>
              <p className="card-description">
                MAE, RMSE, WAPE và MASE: giá trị thấp hơn thể hiện sai số nhỏ hơn.
              </p>
            </div>
            <span className="tag-badge tag-emerald">Backtesting</span>
          </div>

          <div className="modern-table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mô hình</th>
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
                    <td style={{ color: row.bias < 0 ? '#be123c' : '#2563eb', fontWeight: 600 }}>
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
                <BarChart3 size={18} style={{ color: '#2563eb' }} />
                <span>So sánh sai số</span>
              </div>
              <p className="card-description">
                So sánh song song sai số tương đối WAPE (%) và sai số tuyệt đối MAE
              </p>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '0.75rem', border: '1px solid #e5e9ef' }}>
            <Plot
              data={[
                {
                  x: modelNames,
                  y: wapeValues,
                  name: 'WAPE (%)',
                  type: 'bar',
                  marker: { color: '#2563eb' },
                },
                {
                  x: modelNames,
                  y: maeValues,
                  name: 'MAE (đơn vị)',
                  type: 'bar',
                  marker: { color: '#64748b' },
                },
              ]}
              layout={{
                barmode: 'group',
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                margin: { l: 40, r: 20, t: 20, b: 65 },
                font: { color: '#526175', family: 'Arial, sans-serif', size: 11 },
                xaxis: { tickangle: -20, gridcolor: '#e5e9ef' },
                yaxis: { gridcolor: '#e5e9ef' },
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
      <div className="glass-card" >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <CheckCircle2 size={20} style={{ color: '#15803d' }} />
          <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Phương pháp đánh giá</h4>
        </div>
        <div className="grid-cols-3" style={{ gap: '1.25rem' }}>
          <div style={{ fontSize: '0.82rem', color: '#526175', lineHeight: 1.6 }}>
            <strong style={{ color: '#1e293b' }}>Chia theo thời gian:</strong> 13 chu kỳ rolling-origin nối tiếp nhau, tuyệt đối không dùng shuffle hay random-split.
          </div>
          <div style={{ fontSize: '0.82rem', color: '#526175', lineHeight: 1.6 }}>
            <strong style={{ color: '#1e293b' }}>Đặc trưng lịch sử:</strong> Toàn bộ đặc trưng (lag, rolling-mean) đều được dịch chuyển (`shift`) trước khi trích xuất.
          </div>
          <div style={{ fontSize: '0.82rem', color: '#526175', lineHeight: 1.6 }}>
            <strong style={{ color: '#1e293b' }}>Chỉ số phù hợp:</strong> Tránh lỗi chia cho 0 do đặc thù nhiều ngày có doanh số bán bằng 0 ở sản phẩm bán lẻ.
          </div>
        </div>
      </div>
    </div>
  )
}
