import { useMemo, useState } from "react";
import { api } from "../api";
import { fmtDate, fmtNum, fmtPct } from "../format";
import { useAsync } from "../hooks";
import { Plot } from "../components/Plot";
import { Callout, Card, ErrorBox, Loading, Pill } from "../components/ui";
import {
  BASELINE_POLICIES,
  MODEL_CHOICES,
  POLICY_CHOICES,
  POLICY_LABELS,
} from "../theme";
import type { PolicyParamsResponse } from "../types";

const FOLDS = Array.from({ length: 13 }, (_, index) => index);

function paramNumber(data: PolicyParamsResponse | undefined, key: string): number | null {
  const value = data?.params[key];
  return typeof value === "number" ? value : null;
}

export function SkuPage() {
  const [itemId, setItemId] = useState("FOODS_1_067");
  const [model, setModel] = useState("LightGBM");
  const [fold, setFold] = useState(0);
  const [policyName, setPolicyName] = useState("point_forecast");

  const skus = useAsync(() => api.skus(), []);
  const profile = useAsync(() => api.skuProfile(itemId), [itemId]);
  const forecast = useAsync(() => api.forecast(itemId, model, fold), [itemId, model, fold]);
  const policy = useAsync(
    () => api.policy(itemId, policyName, fold, model),
    [itemId, policyName, fold, model],
  );

  const chart = useMemo(() => {
    const data = forecast.data;
    if (!data) return null;

    const dates = data.points.map((point) => point.date);
    const traces: Record<string, unknown>[] = [];

    const hasActual = data.points.some((point) => point.actual !== null && point.actual !== undefined);
    if (hasActual) {
      traces.push({
        type: "scatter",
        mode: "lines",
        name: "Thực tế",
        x: dates,
        y: data.points.map((point) => point.actual ?? null),
        line: { color: "#0f172a", width: 2 },
        hovertemplate: "%{x|%d/%m/%Y}<br>Thực tế: %{y:.2f}<extra></extra>",
      });
    }

    const firstQuantiles = data.points.find((point) => point.quantiles)?.quantiles;
    const lowerKey = firstQuantiles ? Object.keys(firstQuantiles).find((key) => key.includes("0.1")) : undefined;
    const upperKey = firstQuantiles
      ? Object.keys(firstQuantiles).find((key) => key.includes("0.9"))
      : undefined;

    if (data.quantiles_available && lowerKey && upperKey) {
      const lower = lowerKey;
      const upper = upperKey;
      traces.push({
        type: "scatter",
        mode: "lines",
        name: "Cận dưới q0.1",
        x: dates,
        y: data.points.map((point) => point.quantiles?.[lower] ?? null),
        line: { width: 0 },
        hoverinfo: "skip",
        showlegend: false,
      });
      traces.push({
        type: "scatter",
        mode: "lines",
        name: "Khoảng q0.1–q0.9",
        x: dates,
        y: data.points.map((point) => point.quantiles?.[upper] ?? null),
        fill: "tonexty",
        fillcolor: "rgba(37, 99, 235, 0.12)",
        line: { width: 0 },
        hoverinfo: "skip",
      });
    }

    traces.push({
      type: "scatter",
      mode: "lines+markers",
      name: `Dự báo (${data.model})`,
      x: dates,
      y: data.points.map((point) => point.forecast),
      line: { color: "#2563eb", width: 2 },
      marker: { size: 4 },
      hovertemplate: "%{x|%d/%m/%Y}<br>Dự báo: %{y:.2f}<extra></extra>",
    });

    return {
      data: traces,
      layout: {
        legend: { orientation: "h", y: 1.12 },
        yaxis: { title: { text: "Nhu cầu (đơn vị/ngày)" } },
        xaxis: { type: "date" },
      },
    };
  }, [forecast.data]);

  const params = policy.data;
  const policyError =
    policy.error && policy.error.includes("khả dụng") ? policy.error : null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Phase 3–5</p>
          <h1>Khám phá SKU</h1>
          <p className="muted">
            Dự báo 28 ngày và tham số tồn kho của từng SKU theo fold backtest.
          </p>
        </div>
      </header>

      <Card title="Bộ lọc" subtitle="Đổi lựa chọn để tải lại số liệu tương ứng.">
        <div className="filters">
          <label className="field">
            <span>SKU</span>
            <select value={itemId} onChange={(event) => setItemId(event.target.value)}>
              {(skus.data ?? []).map((sku) => (
                <option key={sku.item_id} value={sku.item_id}>
                  {sku.item_id} · {sku.zero_tier}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Mô hình dự báo</span>
            <select value={model} onChange={(event) => setModel(event.target.value)}>
              {MODEL_CHOICES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Fold</span>
            <select value={fold} onChange={(event) => setFold(Number(event.target.value))}>
              {FOLDS.map((value) => (
                <option key={value} value={value}>
                  Fold {value} · origin d_{1577 + 28 * value}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Chính sách tồn kho</span>
            <select
              value={policyName}
              onChange={(event) => setPolicyName(event.target.value)}
            >
              {POLICY_CHOICES.map((name) => (
                <option key={name} value={name}>
                  {POLICY_LABELS[name] ?? name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {BASELINE_POLICIES.has(policyName) && (
          <p className="muted small">
            Chính sách baseline không phụ thuộc mô hình dự báo — lựa chọn mô hình
            bị bỏ qua.
          </p>
        )}
      </Card>

      {profile.data && (
        <div className="chip-row">
          <Pill tone="info">{profile.data.dept_id}</Pill>
          <Pill tone="info">{profile.data.cat_id}</Pill>
          <Pill tone="neutral">zero tier: {profile.data.zero_tier}</Pill>
          <Pill tone="neutral">
            TB {fmtNum(profile.data.mean_daily_sales, 2)} đơn vị/ngày
          </Pill>
          <Pill tone="neutral">
            {fmtPct(profile.data.zero_share)} ngày bán = 0
          </Pill>
          <Pill tone="neutral">
            {fmtDate(profile.data.date_min)} → {fmtDate(profile.data.date_max)}
          </Pill>
        </div>
      )}

      <Card
        title="Dự báo 28 ngày"
        subtitle={
          forecast.data
            ? `${forecast.data.item_id} · ${forecast.data.model} · fold ${forecast.data.fold}`
            : undefined
        }
        actions={
          forecast.data && (
            <Pill tone={forecast.data.quantiles_available ? "ok" : "neutral"}>
              {forecast.data.quantiles_available
                ? "Có phân vị"
                : "Không có phân vị"}
            </Pill>
          )
        }
      >
        {forecast.loading && <Loading />}
        {forecast.error && (
          <ErrorBox message={forecast.error} onRetry={forecast.reload} />
        )}
        {chart && (
          <Plot
            data={chart.data}
            layout={chart.layout}
            height={360}
            ariaLabel={`Biểu đồ dự báo ${itemId}`}
          />
        )}
      </Card>

      <Card
        title="Tham số chính sách tồn kho"
        subtitle={
          params
            ? `${params.policy} · fold ${params.fold} · origin d_${params.origin_day}`
            : undefined
        }
      >
        {policy.loading && <Loading />}
        {policyError && (
          <Callout tone="warn" title="Chính sách không khả dụng">
            {policyError}
          </Callout>
        )}
        {policy.error && !policyError && (
          <ErrorBox message={policy.error} onRetry={policy.reload} />
        )}
        {params && (
          <>
            <div className="stat-grid">
              <div className="stat">
                <span className="stat-label">d̄ — nhu cầu TB/ngày</span>
                <strong className="stat-value">{fmtNum(paramNumber(params, "d_bar"), 4)}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">σ ngày</span>
                <strong className="stat-value">{fmtNum(paramNumber(params, "sigma_d"), 4)}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">Safety stock</span>
                <strong className="stat-value">{fmtNum(paramNumber(params, "safety_stock"), 4)}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">ROP</span>
                <strong className="stat-value">{fmtNum(paramNumber(params, "rop"), 4)}</strong>
              </div>
              <div className="stat">
                <span className="stat-label">Lượng đặt hàng Q</span>
                <strong className="stat-value">{fmtNum(paramNumber(params, "order_qty"), 4)}</strong>
              </div>
            </div>

            <div className="kv-list">
              <div className="kv">
                <span className="muted">Lead time</span>
                <strong>{params.assumptions.lead_time_days} ngày</strong>
              </div>
              <div className="kv">
                <span className="muted">Service level</span>
                <strong>{fmtPct(params.assumptions.service_level)}</strong>
              </div>
              <div className="kv">
                <span className="muted">z</span>
                <strong>{fmtNum(params.assumptions.z, 4)}</strong>
              </div>
              <div className="kv">
                <span className="muted">Số ngày cho Q</span>
                <strong>{params.assumptions.reorder_quantity_days} ngày</strong>
              </div>
              <div className="kv">
                <span className="muted">σ sai số fold trước</span>
                <strong>
                  {params.assumptions.sigma_error_used === null
                    ? "không dùng"
                    : fmtNum(params.assumptions.sigma_error_used, 4)}
                </strong>
              </div>
            </div>

            <Callout tone="warn" title="Giả định tạm">
              Công thức ROP = d̄ × L + SS với SS = z × σ × √L. Các chi phí và
              service level chưa được nhóm duyệt.
            </Callout>
          </>
        )}
      </Card>
    </div>
  );
}
