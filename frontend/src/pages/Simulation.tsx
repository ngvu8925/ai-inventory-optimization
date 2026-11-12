import { useMemo, useState } from "react";
import { api } from "../api";
import { fmtInt, fmtNum, fmtPct } from "../format";
import { useAsync } from "../hooks";
import { Plot } from "../components/Plot";
import { Callout, Card, ErrorBox, Loading, Pill } from "../components/ui";
import { modelColor, SCENARIO_LABELS } from "../theme";

const SCENARIOS = ["normal", "demand_spike", "lead_time_extended"];
const TIER_ORDER = ["smooth", "medium", "intermittent"];
const TIER_LABELS: Record<string, string> = {
  smooth: "Smooth (ít ngày bán = 0)",
  medium: "Medium",
  intermittent: "Intermittent (nhiều ngày bán = 0)",
};

export function SimulationPage() {
  const [scenario, setScenario] = useState("normal");
  const [tierKey, setTierKey] = useState("Baseline|||baseline");

  const compare = useAsync(() => api.compare(scenario), [scenario]);
  const summary = useAsync(() => api.summary(scenario), [scenario]);
  const zeroTier = useAsync(() => api.zeroTier(scenario), [scenario]);

  const rankings = compare.data?.rankings ?? [];

  const costChart = useMemo(() => {
    const top = rankings.slice(0, 12);
    return {
      data: [
        {
          type: "bar",
          x: top.map((row) => `${row.model} · ${row.policy}`),
          y: top.map((row) => row.cost_total),
          marker: { color: top.map((row) => modelColor(row.model)) },
          hovertemplate: "%{x}<br>Chi phí: %{y:,.0f}<extra></extra>",
        },
      ],
      layout: {
        margin: { l: 56, r: 20, t: 12, b: 120 },
        xaxis: { tickangle: -35 },
        yaxis: { title: { text: "Tổng chi phí" } },
      },
    };
  }, [rankings]);

  const tradeoffChart = useMemo(() => {
    const rows = rankings;
    const groups = new Map<string, typeof rows>();
    for (const row of rows) {
      const list = groups.get(row.model) ?? [];
      list.push(row);
      groups.set(row.model, list);
    }
    return {
      data: [...groups.entries()].map(([model, list]) => ({
        type: "scatter",
        mode: "markers",
        name: model,
        x: list.map((row) => row.cost_total),
        y: list.map((row) => row.fill_rate_pooled * 100),
        text: list.map((row) => row.policy),
        marker: { color: modelColor(model), size: 10, line: { width: 1, color: "#ffffff" } },
        hovertemplate:
          "<b>%{text}</b><br>Chi phí: %{x:,.0f}<br>Fill Rate: %{y:.2f}%<extra></extra>",
      })),
      layout: {
        margin: { l: 56, r: 20, t: 12, b: 48 },
        xaxis: { title: { text: "Tổng chi phí" } },
        yaxis: { title: { text: "Fill Rate (%)" } },
        legend: { orientation: "h", y: -0.18 },
      },
    };
  }, [rankings]);

  const tierRows = useMemo(() => {
    const rows = (zeroTier.data ?? []).filter(
      (row) => `${row.model}|||${row.policy}` === tierKey,
    );
    return [...rows].sort(
      (a, b) => TIER_ORDER.indexOf(a.zero_tier) - TIER_ORDER.indexOf(b.zero_tier),
    );
  }, [zeroTier.data, tierKey]);

  const tierChart = useMemo(
    () => ({
      data: [
        {
          type: "bar",
          x: tierRows.map((row) => TIER_LABELS[row.zero_tier] ?? row.zero_tier),
          y: tierRows.map((row) => row.fill_rate_pooled * 100),
          marker: { color: ["#0f766e", "#2563eb", "#dc2626"] },
          hovertemplate: "%{x}<br>Fill Rate: %{y:.2f}%<extra></extra>",
        },
      ],
      layout: {
        margin: { l: 56, r: 20, t: 12, b: 60 },
        yaxis: { title: { text: "Fill Rate (%)" } },
      },
    }),
    [tierRows],
  );

  const policyOptions = useMemo(() => {
    const seen = new Set<string>();
    return (zeroTier.data ?? [])
      .filter((row) => {
        const key = `${row.model}|||${row.policy}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((row) => ({
        key: `${row.model}|||${row.policy}`,
        label: `${row.model} · ${row.policy}`,
      }));
  }, [zeroTier.data]);

  const sortedSummary = useMemo(
    () => [...(summary.data ?? [])].sort((a, b) => a.cost_total - b.cost_total),
    [summary.data],
  );

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Phase 5</p>
          <h1>Mô phỏng tồn kho</h1>
          <p className="muted">
            So sánh 21 chính sách trên 60 SKU × 13 fold. Oracle chỉ là cận dưới
            lý thuyết, không phải mô hình.
          </p>
        </div>
        <Pill tone="info">{fmtInt(rankings.length)} chính sách</Pill>
      </header>

      <div className="segmented" role="tablist" aria-label="Kịch bản mô phỏng">
        {SCENARIOS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={scenario === id}
            className={scenario === id ? "seg active" : "seg"}
            onClick={() => setScenario(id)}
          >
            {SCENARIO_LABELS[id] ?? id}
          </button>
        ))}
      </div>

      {scenario === "normal" ? (
        <Callout tone="info" title="Kịch bản cơ sở">
          Không stress. Nhu cầu và lead time giữ nguyên như dữ liệu lịch sử.
        </Callout>
      ) : (
        <Callout tone="warn" title="Kịch bản stress">
          {scenario === "demand_spike"
            ? "Nhu cầu tăng đột biến (×2) trong giai đoạn mô phỏng."
            : "Lead time kéo dài thêm 14 ngày so với giả định 7 ngày."}
        </Callout>
      )}

      <div className="grid-2">
        <Card
          title="Chi phí theo chính sách"
          subtitle={`12 chính sách tốt nhất · ${compare.data?.scenario_label ?? ""}`}
        >
          {compare.loading && <Loading />}
          {compare.error && (
            <ErrorBox message={compare.error} onRetry={compare.reload} />
          )}
          {compare.data && (
            <Plot
              data={costChart.data}
              layout={costChart.layout}
              height={380}
              ariaLabel="Biểu đồ chi phí theo chính sách"
            />
          )}
        </Card>

        <Card
          title="Đánh đổi chi phí — Fill Rate"
          subtitle="Mỗi điểm là một chính sách; nhóm theo mô hình."
        >
          {compare.loading && <Loading />}
          {compare.error && (
            <ErrorBox message={compare.error} onRetry={compare.reload} />
          )}
          {compare.data && (
            <Plot
              data={tradeoffChart.data}
              layout={tradeoffChart.layout}
              height={380}
              ariaLabel="Biểu đồ đánh đổi chi phí và fill rate"
            />
          )}
        </Card>
      </div>

      <Card
        title="Tách theo mức độ gián đoạn nhu cầu"
        subtitle="Zero-tier được xác định trên tập train, không dùng dữ liệu tương lai."
        actions={
          <select
            className="inline-select"
            value={tierKey}
            onChange={(event) => setTierKey(event.target.value)}
            aria-label="Chọn chính sách để xem theo zero-tier"
          >
            {policyOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        }
      >
        {zeroTier.loading && <Loading />}
        {zeroTier.error && (
          <ErrorBox message={zeroTier.error} onRetry={zeroTier.reload} />
        )}
        {zeroTier.data && tierRows.length > 0 && (
          <div className="grid-2">
            <Plot
              data={tierChart.data}
              layout={tierChart.layout}
              height={320}
              ariaLabel="Fill rate theo zero tier"
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Zero tier</th>
                    <th className="num">Fill Rate</th>
                    <th className="num">Thiếu hàng</th>
                    <th className="num">Chi phí</th>
                    <th className="num">Nhu cầu</th>
                  </tr>
                </thead>
                <tbody>
                  {tierRows.map((row) => (
                    <tr key={row.zero_tier}>
                      <td>{row.zero_tier}</td>
                      <td className="num">{fmtPct(row.fill_rate_pooled)}</td>
                      <td className="num">{fmtPct(row.stockout_rate)}</td>
                      <td className="num">{fmtNum(row.cost_total, 0)}</td>
                      <td className="num">{fmtNum(row.total_demand, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>

      <Card
        title="Bảng đầy đủ"
        subtitle={`${sortedSummary.length} dòng · sắp xếp theo tổng chi phí tăng dần`}
        actions={
          compare.data?.oracle ? <Pill tone="neutral">Oracle tách riêng</Pill> : null
        }
      >
        {summary.loading && <Loading />}
        {summary.error && (
          <ErrorBox message={summary.error} onRetry={summary.reload} />
        )}
        {summary.data && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mô hình</th>
                  <th>Chính sách</th>
                  <th className="num">Chi phí</th>
                  <th className="num">Lưu kho</th>
                  <th className="num">Đặt hàng</th>
                  <th className="num">Thiếu hàng</th>
                  <th className="num">Fill Rate</th>
                  <th className="num">Thiếu hàng %</th>
                  <th className="num">Số đơn</th>
                </tr>
              </thead>
              <tbody>
                {sortedSummary.map((row) => (
                  <tr key={`${row.model}-${row.policy}`}>
                    <td>{row.model}</td>
                    <td>{row.policy}</td>
                    <td className="num">{fmtNum(row.cost_total, 0)}</td>
                    <td className="num">{fmtNum(row.cost_holding, 0)}</td>
                    <td className="num">{fmtNum(row.cost_ordering, 0)}</td>
                    <td className="num">{fmtNum(row.cost_shortage, 0)}</td>
                    <td className="num">{fmtPct(row.fill_rate_pooled)}</td>
                    <td className="num">{fmtPct(row.stockout_rate)}</td>
                    <td className="num">{fmtInt(row.num_orders)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
