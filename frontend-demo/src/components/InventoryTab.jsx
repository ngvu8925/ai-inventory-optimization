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
    fetch('/demo/api/skus')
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
    fetch(`/demo/api/inventory/recommendation/${selectedSku}?scenario=${scenario}&policy=${policy}`)
      .then((res) => res.json())
      .then((data) => setRecommendation(data))
      .catch((err) => console.error('Lỗi tải khuyến nghị:', err))
  }, [selectedSku, scenario, policy])

  // Tải tổng hợp mô phỏng theo kịch bản
  useEffect(() => {
    fetch(`/demo/api/inventory/simulation/summary?scenario=${scenario}`)
      .then((res) => res.json())
      .then((data) => {
        setSimSummary(data)
        setLoading(false)
      })
      .catch((err) => console.error('Lỗi tải tóm tắt:', err))
  }, [scenario])

  // Tải danh sách SKU rủi ro
  useEffect(() => {
    fetch(`/demo/api/inventory/risks?scenario=${scenario}&top_n=5`)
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
          <h2 className="page-title">Tổng quan tồn kho</h2>
          <p className="page-subtitle">
            Theo dõi ngưỡng đặt hàng, tồn kho an toàn và so sánh kết quả mô phỏng.
          </p>
        </div>
      </div>

      {/* Control Bar */}
      <div className="controls-bar">
        {/* Bộ chọn SKU */}
        <div className="control-group">
          <span className="control-label">Mặt hàng</span>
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
          <span className="control-label">Ngành hàng</span>
          <div className="pill-group">
            {[
              { id: 'ALL', label: 'Tất cả' },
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
          <span className="control-label">Kịch bản mô phỏng</span>
          <div className="pill-group">
            <button
              className={`pill-btn ${scenario === 'normal' ? 'active' : ''}`}
              onClick={() => setScenario('normal')}
            >
              Bình thường
            </button>
            <button
              className={`pill-btn ${scenario === 'demand_spike' ? 'active' : ''}`}
              onClick={() => setScenario('demand_spike')}

            >
              Nhu cầu tăng
            </button>
            <button
              className={`pill-btn ${scenario === 'lead_time_extended' ? 'active' : ''}`}
              onClick={() => setScenario('lead_time_extended')}

            >
              Giao hàng trễ
            </button>
          </div>
        </div>
      </div>

      {/* Thông tin nhanh về SKU đang chọn */}
      {currentSkuInfo && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="tag-badge tag-sky">Mã SKU: <strong>{currentSkuInfo.item_id}</strong></span>
          <span className="tag-badge tag-purple">Nhóm hàng: <strong>{currentSkuInfo.dept_id}</strong></span>
          <span className="tag-badge tag-amber">Nhu cầu: <strong>{currentSkuInfo.zero_tier?.toUpperCase()}</strong></span>
          <span className="tag-badge tag-emerald">Cửa hàng: <strong>{currentSkuInfo.store_id} (California)</strong></span>
          <span style={{ fontSize: '0.8rem', color: '#526175', marginLeft: 'auto' }}>
            Lượng bán trong tập huấn luyện: <strong>{currentSkuInfo.total_sales_train?.toLocaleString()} đơn vị</strong>
          </span>
        </div>
      )}

      {/* 4 Thẻ KPI Thông số Đặt hàng */}
      {recommendation && (
        <div className="kpi-grid">
          {/* Card 1: ROP */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Ngưỡng đặt hàng (ROP)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#2563eb' }}>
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
              <div className="kpi-icon-wrap" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#64748b' }}>
                <Boxes size={18} />
              </div>
            </div>
            <div className="kpi-main-val">
              {recommendation.safety_stock}
              <span className="kpi-unit">sản phẩm</span>
            </div>
            <div className="kpi-bottom">
              <span className="tag-badge tag-purple" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>z ≈ 1.645</span>
              <span>Dự phòng biến động nhu cầu</span>
            </div>
          </div>

          {/* Card 3: Order Quantity Q */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Lượng bổ sung (Q)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#15803d' }}>
                <Package size={18} />
              </div>
            </div>
            <div className="kpi-main-val">
              {recommendation.order_quantity}
              <span className="kpi-unit">sản phẩm</span>
            </div>
            <div className="kpi-bottom">
              <span className="tag-badge tag-emerald" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>Chu kỳ 14 ngày</span>
              <span>Lượng bổ sung theo chính sách</span>
            </div>
          </div>

          {/* Card 4: Expected Fill Rate */}
          <div className="kpi-tile">
            <div className="kpi-top">
              <span className="kpi-title">Tỷ lệ phục vụ (Fill Rate)</span>
              <div className="kpi-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#a16207' }}>
                <CheckCircle size={18} />
              </div>
            </div>
            <div className="kpi-main-val" style={{ color: recommendation.expected_fill_rate >= 0.9 ? '#15803d' : '#a16207' }}>
              {(recommendation.expected_fill_rate * 100).toFixed(1)}%
            </div>
            <div className="kpi-bottom">
              <span className={`tag-badge ${recommendation.expected_fill_rate >= 0.9 ? 'tag-emerald' : 'tag-amber'}`} style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }}>
                Mục tiêu: 95%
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
                <DollarSign size={18} style={{ color: '#2563eb' }} />
                <span>Chi phí theo chính sách</span>
              </div>
              <p className="card-description">
                So sánh chi phí lưu kho, đặt hàng và thiếu hàng trong mô phỏng.
              </p>
            </div>
            <span className="tag-badge tag-sky">Kịch bản: {{ normal: 'Bình thường', demand_spike: 'Nhu cầu tăng', lead_time_extended: 'Giao hàng trễ' }[scenario]}</span>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '0.75rem', border: '1px solid #e5e9ef' }}>
            <Plot
              data={[
                {
                  x: policyLabels,
                  y: holdingCosts,
                  name: 'Lưu kho (h=0.002/ngày)',
                  type: 'bar',
                  marker: { color: '#2563eb' },
                },
                {
                  x: policyLabels,
                  y: orderingCosts,
                  name: 'Đặt hàng (K=$5/lần)',
                  type: 'bar',
                  marker: { color: '#15803d' },
                },
                {
                  x: policyLabels,
                  y: shortageCosts,
                  name: 'Thiếu hàng (p=$2/sp)',
                  type: 'bar',
                  marker: { color: '#be123c' },
                },
              ]}
              layout={{
                barmode: 'stack',
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                margin: { l: 45, r: 20, t: 15, b: 65 },
                font: { color: '#526175', family: 'Arial, sans-serif', size: 11 },
                xaxis: { tickangle: -20, gridcolor: '#e5e9ef' },
                yaxis: { gridcolor: '#e5e9ef', title: { text: 'Chi phí ($)', font: { size: 11 } } },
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
                <ShieldAlert size={18} style={{ color: '#be123c' }} />
                <span>Mặt hàng có nguy cơ thiếu hàng</span>
              </div>
              <p className="card-description">
                Các mặt hàng có tỷ lệ đáp ứng thấp nhất trong kịch bản đã chọn.
              </p>
            </div>
            <span className="tag-badge tag-rose">Cần theo dõi</span>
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
                    <td style={{ fontWeight: 700, color: '#1e293b' }}>{r.item_id}</td>
                    <td><span className="tag-badge tag-purple">{r.zero_tier}</span></td>
                    <td style={{ color: r.fill_rate < 0.7 ? '#be123c' : '#a16207', fontWeight: 700 }}>
                      {(r.fill_rate * 100).toFixed(1)}%
                    </td>
                    <td>{(r.stockout_rate * 100).toFixed(1)}%</td>
                    <td>
                      <span className={`tag-badge ${r.risk_level === 'Cao' ? 'tag-rose' : 'tag-amber'}`}>
                        {r.risk_level === 'Cao' ? 'Rủi ro cao' : 'Theo dõi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'rgba(244, 63, 94, 0.08)', borderRadius: '8px', border: '1px solid rgba(244, 63, 94, 0.2)', fontSize: '0.78rem', color: '#9f1239' }}>
            <strong>Lưu ý:</strong> Đây là kết quả mô phỏng. Cần xem đồng thời tỷ lệ đáp ứng và chi phí khi lựa chọn chính sách.
          </div>
        </div>
      </div>

      {/* Bảng Chi tiết Kết quả Mô phỏng Toàn diện */}
      <div className="glass-card">
        <div className="card-header-row">
          <div>
            <div className="card-heading">
              <Layers size={18} style={{ color: '#15803d' }} />
              <span>Kết quả mô phỏng tồn kho</span>
            </div>
            <p className="card-description">
              Đối chiếu tỷ lệ đáp ứng và chi phí của từng mô hình, chính sách.
            </p>
          </div>
        </div>

        <div className="modern-table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Mô hình</th>
                <th>Chính sách</th>
                <th>Fill Rate</th>
                <th>Tỷ lệ thiếu hàng</th>
                <th>Lưu kho</th>
                <th>Đặt hàng</th>
                <th>Thiếu hàng</th>
                <th>Tổng chi phí</th>
              </tr>
            </thead>
            <tbody>
              {simSummary.slice(0, 10).map((row, idx) => (
                <tr key={`${row.model}-${row.policy}-${idx}`}>
                  <td style={{ fontWeight: 700, color: '#1e293b' }}>{row.model}</td>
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
                  <td style={{ color: '#be123c', fontWeight: 600 }}>${row.cost_shortage.toLocaleString()}</td>
                  <td style={{ fontWeight: 800, color: '#2563eb', fontSize: '0.95rem' }}>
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
