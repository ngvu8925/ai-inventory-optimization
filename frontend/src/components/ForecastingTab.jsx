import React, { useEffect, useState } from 'react'
import createPlotlyComponent from 'react-plotly.js/factory'
import Plotly from 'plotly.js-dist-min'
import { TrendingUp, Award, BarChart3, Info } from 'lucide-react'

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
    return <div className="card">Đang tải dữ liệu đánh giá mô hình...</div>
  }

  // Chuẩn bị dữ liệu cho biểu đồ Plotly
  const modelNames = metrics.map((m) => m.model)
  const wapeValues = metrics.map((m) => (m.wape * 100).toFixed(2))
  const maeValues = metrics.map((m) => m.mae.toFixed(3))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="card">
        <div className="card-title">
          <TrendingUp className="nav-logo-icon" size={20} />
          So sánh Hiệu năng Mô hình Dự báo (Rolling-origin 13 Folds)
        </div>
        <p className="card-desc">
          Tất cả các mô hình được đánh giá trên cùng tập 60 SKUs, cùng horizon 28 ngày và cùng quy trình backtest không rò rỉ dữ liệu.
        </p>

        <div className="grid-2">
          {/* Bảng chỉ số */}
          <div className="table-wrapper">
            <table>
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
                    <td style={{ fontWeight: 600 }}>
                      {idx === 0 && <Award size={14} style={{ color: '#f59e0b', marginRight: 4, verticalAlign: 'middle' }} />}
                      {row.model}
                    </td>
                    <td>
                      <span className={`badge ${row.wape < 0.7 ? 'badge-green' : row.wape < 0.8 ? 'badge-blue' : 'badge-amber'}`}>
                        {(row.wape * 100).toFixed(2)}%
                      </span>
                    </td>
                    <td>{row.mase.toFixed(3)}</td>
                    <td>{row.mae.toFixed(3)}</td>
                    <td>{row.rmse.toFixed(3)}</td>
                    <td style={{ color: row.bias < 0 ? '#f43f5e' : '#38bdf8' }}>{row.bias.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Biểu đồ Plotly */}
          <div style={{ background: '#0f172a', borderRadius: '10px', padding: '0.75rem', border: '1px solid #334155' }}>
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
                title: { text: 'So sánh Sai số WAPE (%) & MAE giữa các Mô hình', font: { color: '#f8fafc', size: 14 } },
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                barmode: 'group',
                margin: { l: 40, r: 20, t: 40, b: 60 },
                font: { color: '#94a3b8', family: 'Inter' },
                xaxis: { tickangle: -20, gridcolor: '#1e293b' },
                yaxis: { gridcolor: '#1e293b' },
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

      {/* Thẻ ghi chú & nhận định */}
      <div className="card" style={{ background: 'rgba(30, 41, 59, 0.4)' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <Info size={20} style={{ color: '#38bdf8', marginTop: 2 }} />
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.25rem' }}>Ghi chú Đánh giá Thực nghiệm (Phase 3 & 4)</h4>
            <ul style={{ fontSize: '0.85rem', color: '#94a3b8', paddingLeft: '1.25rem', lineHeight: '1.7' }}>
              <li><strong>LightGBM</strong> và <strong>Chronos Zero-shot</strong> đạt độ chính xác WAPE cao nhất (~62.7% - 64.8%), vượt trội rõ rệt so với Seasonal Naive (79.1%) và Naive (88.4%).</li>
              <li><strong>Bias</strong>: LightGBM duy trì bias cân bằng hơn (-0.14) do tích hợp biến ngoại sinh (giá niêm yết, sự kiện, lịch SNAP California).</li>
              <li>Tuân thủ <strong>Luật số 5</strong> trong AGENTS.md: Không dùng chỉ số MAPE vì tập dữ liệu M5 chứa nhiều ngày có nhu cầu bằng 0 (intermittent demand).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
