import React, { useEffect, useState } from 'react'
import createPlotlyComponent from 'react-plotly.js/factory'
import Plotly from 'plotly.js-dist-min'
import { Package, ShieldAlert, SlidersHorizontal, ArrowDownCircle, CheckCircle2 } from 'lucide-react'

const Plot = createPlotlyComponent(Plotly)

export default function InventoryTab() {
  const [skus, setSkus] = useState([])
  const [selectedSku, setSelectedSku] = useState('FOODS_1_084')
  const [selectedCat, setSelectedCat] = useState('ALL')
  const [scenario, setScenario] = useState('normal')
  const [policy, setPolicy] = useState('baseline')

  const [recommendation, setRecommendation] = useState(null)
  const [simSummary, setSimSummary] = useState([])
  const [risks, setRisks] = useState([])
  const [loading, setLoading] = useState(true)

  // Tải danh sách SKU ban đầu
  useEffect(() => {
    fetch('/api/skus')
      .then((res) => res.json())
      .then((data) => {
        setSkus(data)
        if (data.length > 0) {
          setSelectedSku(data[0].item_id)
        }
      })
      .catch((err) => console.error('Lỗi tải SKUs:', err))
  }, [])

  // Tải thông số tồn kho cho SKU khi selectedSku, scenario, policy thay đổi
  useEffect(() => {
    if (!selectedSku) return
    fetch(`/api/inventory/recommendation/${selectedSku}?scenario=${scenario}&policy=${policy}`)
      .then((res) => res.json())
      .then((data) => setRecommendation(data))
      .catch((err) => console.error('Lỗi tải khuyến nghị tồn kho:', err))
  }, [selectedSku, scenario, policy])

  // Tải tổng hợp mô phỏng theo kịch bản
  useEffect(() => {
    fetch(`/api/inventory/simulation/summary?scenario=${scenario}`)
      .then((res) => res.json())
      .then((data) => {
        setSimSummary(data)
        setLoading(false)
      })
      .catch((err) => console.error('Lỗi tải tóm tắt mô phỏng:', err))
  }, [scenario])

  // Tải cảnh báo rủi ro thiếu hàng
  useEffect(() => {
    fetch(`/api/inventory/risks?scenario=${scenario}&top_n=5`)
      .then((res) => res.json())
      .then((data) => setRisks(data))
      .catch((err) => console.error('Lỗi tải danh sách rủi ro:', err))
  }, [scenario])

  // Lọc danh sách SKU theo ngành hàng
  const filteredSkus = selectedCat === 'ALL' ? skus : skus.filter((s) => s.cat_id === selectedCat)

  // Chuẩn bị dữ liệu cho biểu đồ Plotly phân rã chi phí
  const displaySims = simSummary.slice(0, 6)
  const chartLabels = displaySims.map((s) => `${s.model} (${s.policy.replace('point_forecast', 'PF').replace('baseline', 'Base')})`)
  const holdingCosts = displaySims.map((s) => s.cost_holding)
  const orderingCosts = displaySims.map((s) => s.cost_ordering)
  const shortageCosts = displaySims.map((s) => s.cost_shortage)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Thanh điều khiển lọc và kịch bản */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'block', marginBottom: 4 }}>
              Chọn Mặt hàng (SKU):
            </label>
            <select
              className="select-control"
              value={selectedSku}
              onChange={(e) => setSelectedSku(e.target.value)}
            >
              {filteredSkus.map((s) => (
                <option key={s.item_id} value={s.item_id}>
                  {s.item_id} ({s.cat_id} • {s.zero_tier})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'block', marginBottom: 4 }}>
              Ngành hàng:
            </label>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              {['ALL', 'FOODS', 'HOBBIES', 'HOUSEHOLD'].map((cat) => (
                <button
                  key={cat}
                  className={`preset-chip ${selectedCat === cat ? 'active' : ''}`}
                  style={{
                    backgroundColor: selectedCat === cat ? '#38bdf8' : '#0f172a',
                    color: selectedCat === cat ? '#0f172a' : '#94a3b8',
                    fontWeight: selectedCat === cat ? 600 : 400,
                  }}
                  onClick={() => setSelectedCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'block', marginBottom: 4 }}>
            Kịch bản Mô phỏng Vận hành:
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="preset-chip"
              style={{
                backgroundColor: scenario === 'normal' ? '#10b981' : '#0f172a',
                color: scenario === 'normal' ? '#0f172a' : '#94a3b8',
                fontWeight: scenario === 'normal' ? 600 : 400,
              }}
              onClick={() => setScenario('normal')}
            >
              Chuẩn (Normal)
            </button>
            <button
              className="preset-chip"
              style={{
                backgroundColor: scenario === 'demand_spike' ? '#f59e0b' : '#0f172a',
                color: scenario === 'demand_spike' ? '#0f172a' : '#94a3b8',
                fontWeight: scenario === 'demand_spike' ? 600 : 400,
              }}
              onClick={() => setScenario('demand_spike')}
            >
              Sốc Nhu cầu (+Spike)
            </button>
            <button
              className="preset-chip"
              style={{
                backgroundColor: scenario === 'lead_time_extended' ? '#f43f5e' : '#0f172a',
                color: scenario === 'lead_time_extended' ? '#0f172a' : '#94a3b8',
                fontWeight: scenario === 'lead_time_extended' ? 600 : 400,
              }}
              onClick={() => setScenario('lead_time_extended')}
            >
              Giao trễ (Lead Time x2)
            </button>
          </div>
        </div>
      </div>

      {/* 4 Thẻ KPI Tồn kho cho SKU đã chọn */}
      {recommendation && (
        <div className="grid-4">
          <div className="kpi-card" style={{ borderLeft: '4px solid #38bdf8' }}>
            <div className="kpi-label">Điểm đặt hàng lại (ROP)</div>
            <div className="kpi-value">{recommendation.rop} <span style={{ fontSize: '1rem', color: '#94a3b8' }}>sp</span></div>
            <div className="kpi-subtext">Đặt hàng khi tồn kho ≤ ROP</div>
          </div>

          <div className="kpi-card" style={{ borderLeft: '4px solid #818cf8' }}>
            <div className="kpi-label">Tồn kho an toàn (SS)</div>
            <div className="kpi-value">{recommendation.safety_stock} <span style={{ fontSize: '1rem', color: '#94a3b8' }}>sp</span></div>
            <div className="kpi-subtext">Đệm chống biến động chu kỳ</div>
          </div>

          <div className="kpi-card" style={{ borderLeft: '4px solid #10b981' }}>
            <div className="kpi-label">Lượng đặt hàng (Q)</div>
            <div className="kpi-value">{recommendation.order_quantity} <span style={{ fontSize: '1rem', color: '#94a3b8' }}>sp</span></div>
            <div className="kpi-subtext">Số lượng nhập mỗi đơn hàng</div>
          </div>

          <div className="kpi-card" style={{ borderLeft: '4px solid #f59e0b' }}>
            <div className="kpi-label">Fill Rate Kỳ vọng</div>
            <div className="kpi-value">{(recommendation.expected_fill_rate * 100).toFixed(1)}%</div>
            <div className="kpi-subtext">Tỷ lệ đơn hàng sẵn có giao ngay</div>
          </div>
        </div>
      )}

      {/* Biểu đồ phân rã chi phí & Cảnh báo rủi ro */}
      <div className="grid-2">
        {/* Biểu đồ chi phí Plotly */}
        <div className="card">
          <div className="card-title">
            <SlidersHorizontal size={18} style={{ color: '#38bdf8' }} />
            Cơ cấu Chi phí Vận hành theo Chính sách
          </div>
          <p className="card-desc">Phân rã: Chi phí lưu kho (Holding) + Đặt hàng (Ordering) + Thiếu hàng (Shortage)</p>
          <div style={{ background: '#0f172a', borderRadius: '10px', padding: '0.75rem', border: '1px solid #334155' }}>
            <Plot
              data={[
                {
                  x: chartLabels,
                  y: holdingCosts,
                  name: 'Lưu kho (Holding)',
                  type: 'bar',
                  marker: { color: '#38bdf8' },
                },
                {
                  x: chartLabels,
                  y: orderingCosts,
                  name: 'Đặt hàng (Ordering)',
                  type: 'bar',
                  marker: { color: '#10b981' },
                },
                {
                  x: chartLabels,
                  y: shortageCosts,
                  name: 'Thiếu hàng (Shortage)',
                  type: 'bar',
                  marker: { color: '#f43f5e' },
                },
              ]}
              layout={{
                barmode: 'stack',
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                margin: { l: 40, r: 20, t: 20, b: 60 },
                font: { color: '#94a3b8', family: 'Inter' },
                xaxis: { tickangle: -20, gridcolor: '#1e293b' },
                yaxis: { gridcolor: '#1e293b' },
                legend: { orientation: 'h', y: 1.15, x: 0 },
                autosize: true,
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '300px' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

        {/* Danh sách rủi ro thiếu hàng */}
        <div className="card">
          <div className="card-title">
            <ShieldAlert size={18} style={{ color: '#f43f5e' }} />
            Mặt hàng Có Nguy cơ Thiếu hàng Cao ({scenario})
          </div>
          <p className="card-desc">Top SKU có Fill Rate thấp nhất cần theo dõi đặc biệt</p>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Mã SKU</th>
                  <th>Phân loại</th>
                  <th>Fill Rate</th>
                  <th>Tỷ lệ hết hàng</th>
                  <th>Rủi ro</th>
                </tr>
              </thead>
              <tbody>
                {risks.map((r) => (
                  <tr key={r.item_id}>
                    <td style={{ fontWeight: 600 }}>{r.item_id}</td>
                    <td>{r.zero_tier}</td>
                    <td style={{ color: r.fill_rate < 0.7 ? '#f43f5e' : '#f59e0b', fontWeight: 600 }}>
                      {(r.fill_rate * 100).toFixed(1)}%
                    </td>
                    <td>{(r.stockout_rate * 100).toFixed(1)}%</td>
                    <td>
                      <span className={`badge ${r.risk_level === 'Cao' ? 'badge-rose' : 'badge-amber'}`}>
                        {r.risk_level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bảng so sánh tổng hợp chi phí các chính sách */}
      <div className="card">
        <div className="card-title">
          <CheckCircle2 size={18} style={{ color: '#10b981' }} />
          Bảng Kết quả Mô phỏng Chi tiết ({scenario})
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Mô hình / Chính sách</th>
                <th>Fill Rate Gộp</th>
                <th>Tỷ lệ hết hàng</th>
                <th>Lưu kho</th>
                <th>Đặt hàng</th>
                <th>Thiếu hàng</th>
                <th>Tổng chi phí</th>
              </tr>
            </thead>
            <tbody>
              {simSummary.slice(0, 10).map((row, idx) => (
                <tr key={`${row.model}-${row.policy}-${idx}`}>
                  <td style={{ fontWeight: 600 }}>
                    {row.model} <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>({row.policy})</span>
                  </td>
                  <td>
                    <span className={`badge ${row.fill_rate_pooled > 0.9 ? 'badge-green' : 'badge-amber'}`}>
                      {(row.fill_rate_pooled * 100).toFixed(2)}%
                    </span>
                  </td>
                  <td>{(row.stockout_rate * 100).toFixed(2)}%</td>
                  <td>{row.cost_holding.toLocaleString()}</td>
                  <td>{row.cost_ordering.toLocaleString()}</td>
                  <td style={{ color: '#f43f5e' }}>{row.cost_shortage.toLocaleString()}</td>
                  <td style={{ fontWeight: 700, color: '#38bdf8' }}>{row.cost_total.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
