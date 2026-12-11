"""Data access layer đọc cấu hình và kết quả thực nghiệm đã tính toán."""

from pathlib import Path
from typing import Any, Dict, List, Optional
import pandas as pd
import yaml

from src.config import PROJECT_ROOT


class DataRepository:
    """Repository quản lý việc đọc dữ liệu configs/ và kết quả results/."""

    def __init__(self, root_dir: Optional[Path] = None):
        if root_dir is None:
            # Tự động tìm thư mục gốc repo (chứa configs và results)
            self.root_dir = PROJECT_ROOT
        else:
            self.root_dir = Path(root_dir)

        self.configs_dir = self.root_dir / "configs"
        self.results_dir = self.root_dir / "results"
        self._assumptions: Optional[Dict[str, Any]] = None
        self._skus_df: Optional[pd.DataFrame] = None

    def get_assumptions(self) -> Dict[str, Any]:
        """Đọc file assumptions.yaml chứa mọi giả định chi phí & vận hành."""
        if self._assumptions is None:
            yaml_path = self.configs_dir / "assumptions.yaml"
            if yaml_path.exists():
                with open(yaml_path, "r", encoding="utf-8") as f:
                    self._assumptions = yaml.safe_load(f)
            else:
                self._assumptions = {
                    "lead_time_days": 7,
                    "service_level": 0.95,
                    "ordering_cost": 5.0,
                    "holding_cost_per_unit_per_day": 0.002032,
                    "shortage_cost_per_unit": 2.0,
                    "baseline_window_days": 91,
                    "reorder_quantity_days": 14,
                }
        return self._assumptions

    def get_skus(self) -> List[Dict[str, Any]]:
        """Lấy danh sách 60 SKUs kèm thông tin ngành hàng và phân nhóm zero-sales."""
        if self._skus_df is None:
            csv_path = self.configs_dir / "selected_skus.csv"
            if csv_path.exists():
                self._skus_df = pd.read_csv(csv_path)
            else:
                return []

        # Ghép thêm thông tin zero_tier nếu có file simulation_detail_normal
        sim_detail_path = self.results_dir / "inventory" / "simulation_detail_normal.csv"
        tier_map = {}
        if sim_detail_path.exists():
            try:
                # Đọc cột item_id và zero_tier
                df_tiers = pd.read_csv(sim_detail_path, usecols=["item_id", "zero_tier"]).drop_duplicates(subset=["item_id"])
                tier_map = dict(zip(df_tiers["item_id"], df_tiers["zero_tier"]))
            except Exception:
                pass

        skus = []
        for _, row in self._skus_df.iterrows():
            item_id = str(row["item_id"])
            skus.append({
                "item_id": item_id,
                "dept_id": str(row.get("dept_id", "")),
                "cat_id": str(row.get("cat_id", "")),
                "store_id": str(row.get("store_id", "CA_1")),
                "total_sales_train": float(row.get("total_sales_train", 0.0)),
                "zero_tier": tier_map.get(item_id, "medium"),
            })
        return skus

    def get_sku_detail(self, item_id: str) -> Optional[Dict[str, Any]]:
        """Lấy thông tin chi tiết của 1 SKU."""
        skus = self.get_skus()
        sku_info = next((s for s in skus if s["item_id"] == item_id), None)
        if not sku_info:
            return None

        # Đọc thêm chỉ số từ simulation detail (nếu có)
        sim_detail_path = self.results_dir / "inventory" / "simulation_detail_normal.csv"
        mean_sales = 0.0
        avg_inv = 0.0
        if sim_detail_path.exists():
            try:
                df = pd.read_csv(sim_detail_path)
                df_sku = df[(df["item_id"] == item_id) & (df["policy"] == "baseline")]
                if not df_sku.empty:
                    mean_sales = float(df_sku["total_demand"].mean() / 28.0)
                    avg_inv = float(df_sku["avg_inventory"].mean())
            except Exception:
                pass

        return {
            **sku_info,
            "mean_daily_sales": round(mean_sales, 3),
            "avg_inventory": round(avg_inv, 3),
        }

    def get_forecasting_comparison(self) -> List[Dict[str, Any]]:
        """Lấy bảng so sánh độ chính xác tổng hợp của các mô hình dự báo."""
        # Ưu tiên lấy file tổng hợp toàn bộ mô hình
        comp_path = self.results_dir / "forecasting" / "model_comparison_overall.csv"
        if not comp_path.exists():
            comp_path = self.results_dir / "forecasting" / "comparison_all_models_overall.csv"

        if not comp_path.exists():
            return []

        df = pd.read_csv(comp_path)
        # Chuẩn hóa tên cột
        df.columns = [c.lower() for c in df.columns]
        results = []
        for _, row in df.iterrows():
            results.append({
                "model": str(row.get("model", "")),
                "wape": round(float(row.get("wape", 0.0)), 4),
                "mase": round(float(row.get("mase", 0.0)), 4),
                "mae": round(float(row.get("mae", 0.0)), 4),
                "rmse": round(float(row.get("rmse", 0.0)), 4),
                "bias": round(float(row.get("bias", 0.0)), 4),
                "count": int(row.get("count", 0)),
            })
        return results

    def get_simulation_summary(self, scenario: str = "normal") -> List[Dict[str, Any]]:
        """Lấy kết quả mô phỏng tồn kho theo kịch bản (normal, demand_spike, lead_time_extended)."""
        file_map = {
            "normal": "simulation_summary_normal.csv",
            "demand_spike": "simulation_summary_demand_spike.csv",
            "lead_time_extended": "simulation_summary_lead_time_extended.csv",
        }
        filename = file_map.get(scenario, "simulation_summary_normal.csv")
        csv_path = self.results_dir / "inventory" / filename
        if not csv_path.exists():
            return []

        df = pd.read_csv(csv_path)
        df.columns = [c.lower() for c in df.columns]
        results = []
        for _, row in df.iterrows():
            results.append({
                "model": str(row.get("model", "")),
                "policy": str(row.get("policy", "")),
                "scenario": str(row.get("scenario", scenario)),
                "fill_rate_pooled": round(float(row.get("fill_rate_pooled", 0.0)), 4),
                "fill_rate_mean_per_sku_fold": round(float(row.get("fill_rate_mean_per_sku_fold", 0.0)), 4),
                "stockout_rate": round(float(row.get("stockout_rate", 0.0)), 4),
                "cost_holding": round(float(row.get("cost_holding", 0.0)), 2),
                "cost_ordering": round(float(row.get("cost_ordering", 0.0)), 2),
                "cost_shortage": round(float(row.get("cost_shortage", 0.0)), 2),
                "cost_total": round(float(row.get("cost_total", 0.0)), 2),
                "num_orders": int(row.get("num_orders", 0)),
            })
        return results

    def get_sku_inventory_recommendation(
        self, item_id: str, scenario: str = "normal", policy: str = "baseline"
    ) -> Optional[Dict[str, Any]]:
        """Tính toán/trích xuất thông số đặt hàng (ROP, SS, Q) cho 1 SKU cụ thể."""
        file_map = {
            "normal": "simulation_detail_normal.csv",
            "demand_spike": "simulation_detail_demand_spike.csv",
            "lead_time_extended": "simulation_detail_lead_time_extended.csv",
        }
        filename = file_map.get(scenario, "simulation_detail_normal.csv")
        csv_path = self.results_dir / "inventory" / filename
        if not csv_path.exists():
            return None

        assumptions = self.get_assumptions()
        lead_time = assumptions.get("lead_time_days", 7)
        if scenario == "lead_time_extended":
            lead_time = assumptions.get("lead_time_days_stress", 14)
        service_level = assumptions.get("service_level", 0.95)

        try:
            df = pd.read_csv(csv_path)
            # Lọc theo SKU và policy (nếu policy không khớp thì fallback về baseline)
            df_filtered = df[(df["item_id"] == item_id) & (df["policy"] == policy)]
            if df_filtered.empty:
                df_filtered = df[(df["item_id"] == item_id) & (df["policy"] == "baseline")]

            if df_filtered.empty:
                return None

            rop_avg = float(df_filtered["rop_used"].mean())
            q_avg = float(df_filtered["order_qty_used"].mean())
            avg_inv = float(df_filtered["avg_inventory"].mean())
            fill_rate = float(df_filtered["fill_rate"].mean())
            mean_demand_cycle = float(df_filtered["total_demand"].mean() / 28.0) * lead_time
            # Safety stock ước tính = ROP - nhu cầu trong lead time
            ss_est = max(0.0, rop_avg - mean_demand_cycle)

            return {
                "item_id": item_id,
                "scenario": scenario,
                "policy": policy,
                "lead_time_days": lead_time,
                "service_level": service_level,
                "rop": round(rop_avg, 2),
                "safety_stock": round(ss_est, 2),
                "order_quantity": round(q_avg, 2),
                "avg_inventory": round(avg_inv, 2),
                "expected_fill_rate": round(fill_rate, 4),
            }
        except Exception:
            return None


# Global singleton instance cho ứng dụng
repo = DataRepository()
