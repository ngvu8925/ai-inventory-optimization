import React, { useEffect, useState } from 'react'
import createPlotlyComponent from 'react-plotly.js/factory'
import Plotly from 'plotly.js-dist-min'
import {
  Package,
  ShieldAlert,
  ArrowUpRight,
  TrendingDown,
  Layers,
  Clock,
  CheckCircle,
  AlertOctagon,
  Sparkles,
  Info,
  DollarSign,
  Boxes,
} from 'lucide-react'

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

  // Tải danh sách SKU
  useEffect(() => {
    fetch('/api/skus')
      .then((res) => res.json())
      .then((data) => {
        setSkus(data)
        if (data.length > 0 && !selectedSku) {
          setSelectedSku(data[0].item_id)
        }
      })
      .catch((err) => console.error('Lỗi tải SKUs:', err))
  }, [])

  // Tải khuyến nghị ROP/SS cho SKU
  useEffect(() => {
    if (!selectedSku) return
    fetch(`/api/inventory/recommendation/${selectedSku}?scenario=${scenario}&policy=${policy}`)
      .then((res) => res.json())
      .then((data) => setRecommendation(data))
      .catch((err) => console.error('Lỗi tải khuyến nghị:', err))
  }, [selectedSku, scenario, policy])

  // Tải tổng hợp mô phỏng theo kịch bản
  useEffect(() => {
    fetch(`/api/inventory/simulation/summary?scenario=${scenario}`)
      .then((res) => res.json())
      .then((data) => {
        setSimSummary(data)
        setLoading(false)
      })
      .catch((err) => console.error('Lỗi tải tóm tắt:', err))
  }, [scenario])

  // Tải danh sách SKU rủi ro
  useEffect(() => {
    fetch(`/api/inventory/risks?scenario=${scenario}&top_n=5`)
      .then((res) => res.json())
      .then((data) => setRisks(data))
      .catch((err) => console.error('Lỗi tải rủi ro:', err))
  }, [scenario])

  const filteredSkus = selectedCat === 'ALL' ? skus : skus.filter((s) => s.cat_id === selectedCat)
  const currentSkuInfo = skus.find((s) => s.item_id === selectedSku)

  // Chuẩn bị dữ liệu cho biểu đồ Plotly cơ cấu chi phí
  const displaySims = simSummary.slice(0, 6)
  const policyLabels = displaySims.map((s) => {
    const p = s.policy.replace('point_forecast_error_sigma', 'PF-Error-σ')
      .replace('point_forecast_window_sigma', 'PF-Win-σ')
      .replace('point_forecast', 'PF-Std')
      .replace('baseline_full_history', 'Base-Full')
      .replace('baseline', 'Baseline')
      .replace('quantile_forecast', 'Quantile')
    return `${s.model} (${p})`
  })

  const holdingCosts = displaySims.map((s) => s.cost_holding)
  const orderingCosts = displaySims.map((s) => s.cost_ordering)
  const shortageCosts = displaySims.map((s) => s.cost_shortage)
  const fillRates = displaySims.map((s) => (s.fill_rate_pooled * 100).toFixed(1))

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Quản lý & Tối ưu Tồn kho Thông minh</h2>
          <p className="page-subtitle">
            Mô phỏng vận hành chuỗi cung ứng theo mô hình Lost Sales, đánh giá Reorder Point (ROP) và Safety Stock (SS).
          </p>
        </div>
      </div>

      {/* Control Bar */}
      <div className="controls-bar">
        {/* Bộ chọn SKU */}
        <div className="control-group">
          <span className="control-label">Chọn SKU Phân tích:</span>
          <select
            className="modern-select"
            value={selectedSku}
            onChange={(e) => setSelectedSku(e.target.value)}
          >
            {filteredSkus.map((s) => (
              <option key={s.item_id} value={s.item_id}>
                {s.item_id} — {s.cat_id} ({s.zero_tier})
              </option>
            ))}
          </select>
        </div>

        {/* Lọc theo Ngành hàng */}
        <div className="control-group">
          <span className="control-label">Ngành hàng:</span>
          <div className="pill-group">
            {[
              { id: 'ALL', label: 'Tất cả (60)' },
              { id: 'FOODS', label: 'Thực phẩm' },
              { id: 'HOBBIES', label: 'Sở thích' },
              { id: 'HOUSEHOLD', label: 'Gia dụng' },
            ].map((cat) => (
              <button
                key={cat.id}
                className={`pill-btn ${selectedCat === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCat(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chuyển đổi Kịch bản Vận hành */}
        <div className="control-group">
          <span className="control-label">Kịch bản Stress-test:</span>
          <div className="pill-group">
            <button
              className={`pill-btn ${scenario === 'normal' ? 'active' : ''}`}
              onClick={() => setScenario('normal')}
            >
              Chuẩn (L=7d)
            </button>
            <button
              className={`pill-btn ${scenario === 'demand_spike' ? 'active' : ''}`}
              onClick={() => setScenario('demand_spike')}
              style={scenario === 'demand_spike' ? { backgroundColor: '#f59e0b', color: '#000' } : {}}
            >
              Sốc Nhu cầu
            </button>
            <button
              className={`pill-btn ${scenario === 'lead_time_extended' ? 'active' : ''}`}
              onClick={() => setScenario('lead_time_extended')}
              style={scenario === 'lead_time_extended' ? { backgroundColor: '#f43f5e', color: '#fff' } : {}}
            >
              Giao trễ (L=14d)
            </button>
          </div>
        </div>
      </div>

      {/* Thông tin nhanh về SKU đang chọn */}
      {currentSkuInfo && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="tag-badge tag-sky">Mã SKU: <strong>{currentSkuInfo.item_id}</strong></span>
          <span className="tag-badge tag-purple">Phân nhóm: <strong>{currentSkuInfo.dept_id}</strong></span>
          <span className="tag-badge tag-amber">Mô hình bán: <strong>{currentSkuInfo.zero_tier?.toUpperCase()}</strong></span>
          <span className="tag-badge tag-emerald">Đại lý: <strong>{currentSkuInfo.store_id} (California)</strong></span>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: 'auto' }}>
            Tổng sản lượng bán tập huấn luyện: <strong>{currentSkuInfo.total_sales_train?.toLocaleString()} đơn vị</strong>
          </span>
        </div>
      )}

      {/* 4 Thẻ KPI Thông số Đặt hàng */}
      {recommendation && (
        <div className="kpi-grid">
          {/* Card 1: ROP */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Điểm đặt hàng lại (ROP)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
                <ArrowUpRight size={18} />
              </div>
            </div>
            <div className="kpi-main-val">
              {recommendation.rop}
              <span className="kpi-unit">sản phẩm</span>
            </div>
            <div className="kpi-bottom">
              <span className="tag-badge tag-sky" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>Ngưỡng báo động</span>
              <span>Đặt ngay khi tồn kho ≤ {recommendation.rop}</span>
            </div>
          </div>

          {/* Card 2: Safety Stock */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Tồn kho an toàn (SS)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8' }}>
                <Boxes size={18} />
              </div>
            </div>
            <div className="kpi-main-val">
              {recommendation.safety_stock}
              <span className="kpi-unit">sản phẩm</span>
            </div>
            <div className="kpi-bottom">
              <span className="tag-badge tag-purple" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>z ≈ 1.645</span>
              <span>Đệm chống trễ hạn & tăng vọt</span>
            </div>
          </div>

          {/* Card 3: Order Quantity Q */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Lượng bổ sung mỗi lần (Q)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
                <Package size={18} />
              </div>
            </div>
            <div className="kpi-main-val">
              {recommendation.order_quantity}
              <span className="kpi-unit">sản phẩm</span>
            </div>
            <div className="kpi-bottom">
              <span className="tag-badge tag-emerald" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>Chu kỳ 14 ngày</span>
              <span>Quy mô tối ưu chi phí đặt hàng</span>
            </div>
          </div>

          {/* Card 4: Expected Fill Rate */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Tỷ lệ phục vụ (Fill Rate)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                <CheckCircle size={18} />
              </div>
            </div>
            <div className="kpi-main-val" style={{ color: recommendation.expected_fill_rate >= 0.9 ? '#10b981' : '#f59e0b' }}>
              {(recommendation.expected_fill_rate * 100).toFixed(1)}%
            </div>
            <div className="kpi-bottom">
              <span className={`tag-badge ${recommendation.expected_fill_rate >= 0.9 ? 'tag-emerald' : 'tag-amber'}`} style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>
                Target: 95%
              </span>
              <span>Tồn kho TB: {recommendation.avg_inventory} sp</span>
            </div>
          </div>
        </div>
      )}

      {/* Grid 2 Cột: Biểu đồ Cơ cấu Chi phí & Cảnh báo Rủi ro */}
      <div className="grid-cols-2">
        {/* Biểu đồ Plotly Phân rã Chi phí */}
        <div className="glass-card">
          <div className="card-header-row">
            <div>
              <div className="card-heading">
                <DollarSign size={18} style={{ color: '#38bdf8' }} />
                <span>Cơ cấu Chi phí Vận hành theo Chính sách</span>
              </div>
              <p className="card-description">
                Tổng hợp chi phí Lưu kho (Holding) + Đặt hàng (Ordering) + Phạt thiếu hàng (Shortage)
              </p>
            </div>
            <span className="tag-badge tag-sky">Kịch bản: {scenario.toUpperCase()}</span>
          </div>

          <div style={{ background: '#0a0f1d', borderRadius: '12px', padding: '0.75rem', border: '1px solid rgba(255,255,255,0.06)' }}>
            <Plot
              data={[
                {
                  x: policyLabels,
                  y: holdingCosts,
                  name: 'Lưu kho (h=0.002/ngày)',
                  type: 'bar',
                  marker: { color: '#38bdf8' },
                },
                {
                  x: policyLabels,
                  y: orderingCosts,
                  name: 'Đặt hàng (K=$5/lần)',
                  type: 'bar',
                  marker: { color: '#10b981' },
                },
                {
                  x: policyLabels,
                  y: shortageCosts,
                  name: 'Thiếu hàng (p=$2/sp)',
                  type: 'bar',
                  marker: { color: '#f43f5e' },
                },
              ]}
              layout={{
                barmode: 'stack',
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                margin: { l: 45, r: 20, t: 15, b: 65 },
                font: { color: '#94a3b8', family: 'Plus Jakarta Sans, sans-serif', size: 11 },
                xaxis: { tickangle: -20, gridcolor: 'rgba(255,255,255,0.05)' },
                yaxis: { gridcolor: 'rgba(255,255,255,0.05)', title: { text: 'Chi phí ($)', font: { size: 11 } } },
                legend: { orientation: 'h', y: 1.15, x: 0 },
                autosize: true,
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '320px' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

        {/* Danh sách SKU Nguy cơ Thiếu hàng Cao */}
        <div className="glass-card">
          <div className="card-header-row">
            <div>
              <div className="card-heading">
                <ShieldAlert size={18} style={{ color: '#f43f5e' }} />
                <span>Theo dõi Nguy cơ Hết hàng (Stockout Watchlist)</span>
              </div>
              <p className="card-description">
                Top 5 SKU có tỷ lệ đáp ứng Fill Rate thấp nhất trong điều kiện thử thách
              </p>
            </div>
            <span className="tag-badge tag-rose">Critical</span>
          </div>

          <div className="modern-table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Mã SKU</th>
                  <th>Phân loại</th>
                  <th>Fill Rate</th>
                  <th>Tỷ lệ đứt hàng</th>
                  <th>Mức rủi ro</th>
                </tr>
              </thead>
              <tbody>
                {risks.map((r) => (
                  <tr key={r.item_id}>
                    <td style={{ fontWeight: 700, color: '#f8fafc' }}>{r.item_id}</td>
                    <td><span className="tag-badge tag-purple">{r.zero_tier}</span></td>
                    <td style={{ color: r.fill_rate < 0.7 ? '#f43f5e' : '#f59e0b', fontWeight: 700 }}>
                      {(r.fill_rate * 100).toFixed(1)}%
                    </td>
                    <td>{(r.stockout_rate * 100).toFixed(1)}%</td>
                    <td>
                      <span className={`tag-badge ${r.risk_level === 'Cao' ? 'tag-rose' : 'tag-amber'}`}>
                        {r.risk_level === 'Cao' ? '🚨 Rủi ro Cao' : '⚠️ Theo dõi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'rgba(244, 63, 94, 0.08)', borderRadius: '8px', border: '1px solid rgba(244, 63, 94, 0.2)', fontSize: '0.78rem', color: '#fda4af' }}>
            💡 <strong>Khuyến nghị vận hành:</strong> Các mặt hàng trên chủ yếu thuộc nhóm nhu cầu gián đoạn (nhiều ngày doanh số = 0). Để hạn chế đứt hàng trong mùa cao điểm, cần tăng hệ số an toàn z hoặc nâng chu kỳ đặt hàng Q.
          </div>
        </div>
      </div>

      {/* Bảng Chi tiết Kết quả Mô phỏng Toàn diện */}
      <div className="glass-card">
        <div className="card-header-row">
          <div>
            <div className="card-heading">
              <Layers size={18} style={{ color: '#10b981' }} />
              <span>Ma trận So sánh Chính sách Tồn kho Đầy đủ (Phase 5)</span>
            </div>
            <p className="card-description">
              Tổng hợp số liệu từ 13 chu kỳ backtesting cho tất cả các biến thể chính sách ROP
            </p>
          </div>
        </div>

        <div className="modern-table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Mô hình Nguồn</th>
                <th>Chính sách Tồn kho</th>
                <th>Fill Rate Gộp</th>
                <th>Tỷ lệ Hết hàng</th>
                <th>Chi phí Lưu kho</th>
                <th>Chi phí Đặt hàng</th>
                <th>Chi phí Thiếu hàng</th>
                <th>Tổng Chi phí</th>
              </tr>
            </thead>
            <tbody>
              {simSummary.slice(0, 10).map((row, idx) => (
                <tr key={`${row.model}-${row.policy}-${idx}`}>
                  <td style={{ fontWeight: 700, color: '#f8fafc' }}>{row.model}</td>
                  <td>
                    <span className="tag-badge tag-sky" style={{ fontFamily: 'var(--font-mono)' }}>
                      {row.policy}
                    </span>
                  </td>
                  <td>
                    <span className={`tag-badge ${row.fill_rate_pooled >= 0.92 ? 'tag-emerald' : 'tag-amber'}`}>
                      {(row.fill_rate_pooled * 100).toFixed(2)}%
                    </span>
                  </td>
                  <td>{(row.stockout_rate * 100).toFixed(2)}%</td>
                  <td>${row.cost_holding.toLocaleString()}</td>
                  <td>${row.cost_ordering.toLocaleString()}</td>
                  <td style={{ color: '#f43f5e', fontWeight: 600 }}>${row.cost_shortage.toLocaleString()}</td>
                  <td style={{ fontWeight: 800, color: '#38bdf8', fontSize: '0.95rem' }}>
                    ${row.cost_total.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
