import { useMemo } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { fmtInt, fmtNum, fmtPct, fmtSignedPct } from "../format";
import { useAsync } from "../hooks";
import { Plot } from "../components/Plot";
import { Callout, Card, ErrorBox, Loading, Pill, Stat } from "../components/ui";
import { modelColor } from "../theme";

export function OverviewPage() {
  const skus = useAsync(() => api.skus(), []);
  const compare = useAsync(() => api.compare("normal"), []);
  const metrics = useAsync(() => api.metrics(), []);
  const assumptions = useAsync(() => api.assumptions(), []);
  const status = useAsync(() => api.assistantStatus(), []);

  const rankings = compare.data?.rankings ?? [];
  const baseline = rankings.find(
    (row) => row.model === "Baseline" && row.policy === "baseline",
  );

  const costChart = useMemo(() => {
    const top = rankings.slice(0, 12);
    const labels = top.map((row) => `${row.model} · ${row.policy}`).reverse();
    const values = top.map((row) => row.cost_total).reverse();
    const colors = top.map((row) => modelColor(row.model)).reverse();
    return {
      data: [
        {
          type: "bar",
          orientation: "h",
          x: values,
          y: labels,
          marker: { color: colors },
          hovertemplate: "%{y}<br>Tổng chi phí: %{x:,.0f} ₫<extra></extra>",
        },
      ],
      layout: {
        margin: { l: 230, r: 24, t: 12, b: 40 },
        xaxis: { title: { text: "Tổng chi phí mô phỏng (đơn vị tiền tệ của M5)" } },
      },
    };
  }, [rankings]);

  const wapeChart = useMemo(() => {
    const rows = [...(metrics.data ?? [])].sort((a, b) => a.WAPE - b.WAPE);
    return {
      data: [
        {
          type: "bar",
          x: rows.map((row) => row.model),
          y: rows.map((row) => row.WAPE),
          marker: { color: rows.map((row) => modelColor(row.model)) },
          hovertemplate: "%{x}<br>WAPE: %{y:.2f}%<extra></extra>",
        },
      ],
      layout: {
        margin: { l: 56, r: 20, t: 12, b: 76 },
        yaxis: { title: { text: "WAPE (%)" } },
      },
    };
  }, [metrics.data]);

  const assumptionRows = useMemo(() => {
    const values = assumptions.data?.values ?? {};
    const labels: Record<string, string> = {
      lead_time_days: "Lead time (ngày)",
      service_level: "Service level",
      reorder_quantity_days: "Số ngày cho lượng đặt hàng",
      baseline_window_days: "Cửa sổ baseline (ngày)",
      initial_inventory_days: "Tồn kho ban đầu (ngày nhu cầu)",
      initial_inventory_lookback_days: "Lookback tồn kho ban đầu (ngày)",
      holding_cost_per_unit_per_day: "Chi phí lưu kho / đơn vị / ngày",
      ordering_cost: "Chi phí một lần đặt hàng",
      shortage_cost_per_unit: "Chi phí thiếu hàng / đơn vị",
    };
    const rows: { key: string; label: string; value: string }[] = [];
    for (const [key, value] of Object.entries(values)) {
      if (key === "stress" || value === null || typeof value === "object") continue;
      let display: string;
      if (key === "service_level" && typeof value === "number") {
        display = fmtPct(value, 0);
      } else if (typeof value === "number") {
        display = Number.isInteger(value) ? fmtInt(value) : fmtNum(value, 6);
      } else {
        display = String(value);
      }
      rows.push({ key, label: labels[key] ?? key, value: display });
    }
    const stress = values.stress as
      | { demand_spike_factor?: number; lead_time_days_extended?: number }
      | undefined;
    if (stress) {
      rows.push({
        key: "stress",
        label: "Kịch bản stress",
        value: `Nhu cầu ×${stress.demand_spike_factor ?? "?"} · Lead time ${stress.lead_time_days_extended ?? "?"} ngày`,
      });
    }
    return rows;
  }, [assumptions.data]);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Dashboard · Phase 7</p>
          <h1>Tổng quan hệ thống</h1>
          <p className="muted">
            Dữ liệu M5, store CA_1, 60 SKU. Số liệu đọc trực tiếp từ backend
            Phase 3–5, không tính lại trên trình duyệt.
          </p>
        </div>
        <Pill tone={status.data?.configured ? "ok" : "warn"}>
          {status.data?.configured
            ? `LLM: ${status.data.model}`
            : "LLM: chưa có API key"}
        </Pill>
      </header>

      <Callout tone="warn" title="Giả định chi phí là tạm thời">
        Chi phí đặt hàng / lưu kho / thiếu hàng và service level chưa được nhóm
        duyệt. Mọi so sánh chi phí dưới đây chỉ có ý nghĩa trong bộ giả định đó.
      </Callout>

      <div className="stat-grid">
        <Stat
          label="SKU trong phạm vi"
          value={skus.data ? fmtInt(skus.data.length) : "—"}
          hint="store CA_1"
        />
        <Stat
          label="Mô hình so sánh"
          value={metrics.data ? fmtInt(metrics.data.length) : "—"}
          hint="baseline → TSFM"
        />
        <Stat
          label="Chính sách mô phỏng"
          value={rankings.length ? fmtInt(rankings.length + 1) : "—"}
          hint="21 chính sách + Oracle"
        />
        <Stat
          label="Fold backtest"
          value="13"
          hint="rolling origin, horizon 28 ngày"
        />
        <Stat
          label="Fill Rate baseline"
          value={baseline ? fmtPct(baseline.fill_rate_pooled) : "—"}
          hint="kịch bản cơ sở"
        />
      </div>

      <div className="grid-2">
        <Card
          title="Xếp hạng chính sách — kịch bản cơ sở"
          subtitle="Theo tổng chi phí mô phỏng, đã loại Oracle khỏi bảng xếp hạng."
          actions={
            <Link className="btn btn-ghost" to="/simulation">
              Xem chi tiết
            </Link>
          }
        >
          {compare.loading && <Loading />}
          {compare.error && (
            <ErrorBox message={compare.error} onRetry={compare.reload} />
          )}
          {compare.data && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Mô hình / chính sách</th>
                    <th className="num">Chi phí</th>
                    <th className="num">So baseline</th>
                    <th className="num">Fill Rate</th>
                    <th className="num">Thiếu hàng</th>
                  </tr>
                </thead>
                <tbody>
                  {rankings.slice(0, 8).map((row) => (
                    <tr key={`${row.model}-${row.policy}`}>
                      <td>{row.rank}</td>
                      <td>
                        <span className="cell-title">{row.model}</span>
                        <span className="muted small block">{row.policy}</span>
                      </td>
                      <td className="num">{fmtNum(row.cost_total, 0)}</td>
                      <td
                        className={`num ${
                          row.pct_cost_vs_baseline < 0 ? "good" : ""
                        }`}
                      >
                        {row.rank === 1 && row.policy === "baseline"
                          ? "—"
                          : fmtSignedPct(row.pct_cost_vs_baseline)}
                      </td>
                      <td className="num">{fmtPct(row.fill_rate_pooled)}</td>
                      <td className="num">{fmtPct(row.stockout_rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Chi phí 12 chính sách tốt nhất"
          subtitle="Đơn vị tiền tệ theo dữ liệu M5; càng thấp càng tốt."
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
              ariaLabel="Biểu đồ chi phí 12 chính sách tốt nhất"
            />
          )}
        </Card>
      </div>

      <div className="grid-2">
        <Card
          title="Sai số dự báo theo mô hình"
          subtitle="WAPE thấp hơn là tốt hơn; đánh giá trên cùng 13 fold."
        >
          {metrics.loading && <Loading />}
          {metrics.error && (
            <ErrorBox message={metrics.error} onRetry={metrics.reload} />
          )}
          {metrics.data && (
            <>
              <Plot
                data={wapeChart.data}
                layout={wapeChart.layout}
                height={320}
                ariaLabel="Biểu đồ WAPE theo mô hình"
              />
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Mô hình</th>
                      <th className="num">WAPE</th>
                      <th className="num">MASE</th>
                      <th className="num">MAE</th>
                      <th className="num">RMSE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...metrics.data]
                      .sort((a, b) => a.WAPE - b.WAPE)
                      .map((row) => (
                        <tr key={row.model}>
                          <td>{row.model}</td>
                          <td className="num">{fmtNum(row.WAPE, 2)}%</td>
                          <td className="num">{fmtNum(row.MASE, 3)}</td>
                          <td className="num">{fmtNum(row.MAE, 3)}</td>
                          <td className="num">{fmtNum(row.RMSE, 3)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>

        <Card
          title="Giả định đang dùng"
          subtitle={assumptions.data?.source}
        >
          {assumptions.loading && <Loading />}
          {assumptions.error && (
            <ErrorBox message={assumptions.error} onRetry={assumptions.reload} />
          )}
          {assumptions.data && (
            <>
              <div className="kv-list">
                {assumptionRows.map((row) => (
                  <div className="kv" key={row.key}>
                    <span className="muted">{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                ))}
              </div>
              <Callout tone="warn" title="Chưa được duyệt">
                {assumptions.data.note}
              </Callout>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
