import { NavLink, Route, Routes } from "react-router-dom";
import { OverviewPage } from "./pages/Overview";
import { SkuPage } from "./pages/SkuPage";
import { SimulationPage } from "./pages/Simulation";
import { AssistantPage } from "./pages/Assistant";

const NAV = [
  { to: "/", label: "Tổng quan", end: true },
  { to: "/sku", label: "Khám phá SKU", end: false },
  { to: "/simulation", label: "Mô phỏng", end: false },
  { to: "/assistant", label: "Trợ lý LLM", end: false },
];

export default function App() {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            ▦
          </span>
          <div>
            <p className="brand-title">Demand &amp; Inventory</p>
            <p className="brand-sub">M5 · CA_1 · 60 SKU</p>
          </div>
        </div>

        <nav className="nav" aria-label="Điều hướng chính">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {item.label}
            </NavLink>
          ))}
          <a className="nav-link" href="/demo/">Cửa hàng demo</a>
          <a className="nav-link" href="/report">Báo cáo NCKH</a>
          <a className="nav-link" href="/slides">Slide thuyết trình</a>
        </nav>

        <div className="sidebar-foot">
          <p>Phase 7 · Dashboard</p>
          <p className="small">Số liệu từ backend Phase 3–5</p>
        </div>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/sku" element={<SkuPage />} />
          <Route path="/simulation" element={<SimulationPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route
            path="*"
            element={
              <div className="page">
                <h1>Không tìm thấy trang</h1>
                <p className="muted">
                  Quay lại <NavLink to="/">Tổng quan</NavLink>.
                </p>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
