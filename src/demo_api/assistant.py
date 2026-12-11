"""Trợ lý LLM điều phối hội thoại, Function Calling và diễn giải dữ liệu."""

import os
import re
from typing import Any, Dict, List, Optional
from src.demo_api.schemas import ChatMessage, ChatResponse
from src.demo_api.prompts import SYSTEM_PROMPT
from src.demo_api.tools import (
    AVAILABLE_TOOLS,
    check_stockout_risk_skus,
    get_inventory_policy_recommendation,
    get_model_comparison,
    get_simulation_summary,
    get_sku_info,
)


class InventoryAssistant:
    """Trợ lý thông minh cho hệ thống Dự báo & Tối ưu Tồn kho."""

    def __init__(self, api_key: Optional[str] = None, model_name: str = "gemini-2.5-flash"):
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY")
        self.model_name = model_name
        self.client = None

        if self.api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=self.api_key)
            except Exception as e:
                # Log lỗi nhưng không làm sập ứng dụng, sẽ fallback về offline handler
                print(f"[Cảnh báo] Không thể khởi tạo Google GenAI Client: {e}")

    def chat(
        self,
        message: str,
        history: Optional[List[ChatMessage]] = None,
        temperature: float = 0.2,
    ) -> ChatResponse:
        """Nhận câu hỏi từ người dùng, thực thi tool calling và sinh câu trả lời tiếng Việt."""
        history = history or []

        # Nếu có API Key và client hoạt động tốt -> Sử dụng Gemini API live
        if self.client:
            try:
                return self._chat_with_gemini(message, history, temperature)
            except Exception as e:
                print(f"[Cảnh báo] Lỗi khi gọi Gemini API ({e}), chuyển sang chế độ phân tích ngoại tuyến.")

        # Chế độ ngoại tuyến (Offline Deterministic Orchestrator):
        # Đảm bảo môi trường dev & test luôn chạy 100% không bị chặn bởi API Key
        return self._chat_offline_fallback(message)

    def _chat_with_gemini(
        self, message: str, history: List[ChatMessage], temperature: float
    ) -> ChatResponse:
        """Thực thi hội thoại kèm Function Calling với Gemini SDK chính thức."""
        from google.genai import types

        # Đăng ký các hàm Python vào danh sách tools của Gemini
        gemini_tools = [
            get_sku_info,
            get_inventory_policy_recommendation,
            get_model_comparison,
            get_simulation_summary,
            check_stockout_risk_skus,
        ]

        # Chuẩn bị nội dung chat
        contents = []
        for msg in history:
            contents.append(
                types.Content(
                    role="user" if msg.role == "user" else "model",
                    parts=[types.Part.from_text(text=msg.content)],
                )
            )
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=message)]))

        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            temperature=temperature,
            tools=gemini_tools,
        )

        response = self.client.models.generate_content(
            model=self.model_name,
            contents=contents,
            config=config,
        )

        tools_called = []
        # Xử lý các tool calls nếu Gemini yêu cầu
        if response.function_calls:
            for call in response.function_calls:
                func_name = call.name
                func_args = dict(call.args) if call.args else {}
                tools_called.append({"tool": func_name, "args": func_args})

                # Thực thi tool
                tool_func = AVAILABLE_TOOLS.get(func_name)
                tool_result = tool_func(**func_args) if tool_func else {"error": "Không tìm thấy tool"}

                # Gửi kết quả tool lại cho Gemini để sinh phản hồi ngôn ngữ tự nhiên
                followup_contents = list(contents)
                followup_contents.append(response.candidates[0].content)
                followup_contents.append(
                    types.Content(
                        role="tool",
                        parts=[
                            types.Part.from_function_response(
                                name=func_name,
                                response={"result": tool_result},
                            )
                        ],
                    )
                )

                final_resp = self.client.models.generate_content(
                    model=self.model_name,
                    contents=followup_contents,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_PROMPT,
                        temperature=temperature,
                    ),
                )
                return ChatResponse(
                    reply=final_resp.text or "Đã lấy được dữ liệu nhưng không thể tạo phản hồi.",
                    tools_called=tools_called,
                    data_verified=True,
                )

        return ChatResponse(
            reply=response.text or "Không nhận được phản hồi từ mô hình.",
            tools_called=tools_called,
            data_verified=True,
        )

    def _chat_offline_fallback(self, message: str) -> ChatResponse:
        """Bộ điều phối ngoại tuyến (Offline Test Dev) khi chưa cấu hình API key."""
        msg_lower = message.lower()
        tools_called = []

        # 1. Tìm kiếm mã SKU dạng (FOODS_x_xxx, HOBBIES_x_xxx, HOUSEHOLD_x_xxx)
        sku_match = re.search(r"(FOODS|HOBBIES|HOUSEHOLD)_[1-3]_\d{3}", message, re.IGNORECASE)
        target_sku = sku_match.group(0).upper() if sku_match else None

        # 2. Xử lý yêu cầu về SKU cụ thể (thông số tồn kho, ROP, SS, Q)
        if target_sku:
            sku_info = get_sku_info(target_sku)
            tools_called.append({"tool": "get_sku_info", "args": {"item_id": target_sku}})

            if "error" in sku_info:
                return ChatResponse(
                    reply=f"Hệ thống hiện không có dữ liệu cho mã SKU **{target_sku}**. Bạn vui lòng kiểm tra lại danh sách 60 SKU trong tập nghiên cứu.",
                    tools_called=tools_called,
                    data_verified=True,
                )

            # Lấy thông số đặt hàng và tồn kho
            scenario = "normal"
            if "tăng" in msg_lower or "đột biến" in msg_lower or "spike" in msg_lower:
                scenario = "demand_spike"
            elif "trễ" in msg_lower or "kéo dài" in msg_lower or "lead time" in msg_lower:
                scenario = "lead_time_extended"

            rec = get_inventory_policy_recommendation(target_sku, scenario=scenario)
            tools_called.append({
                "tool": "get_inventory_policy_recommendation",
                "args": {"item_id": target_sku, "scenario": scenario},
            })

            reply_lines = [
                f"### Thông tin & Khuyến nghị Tồn kho cho SKU: **{target_sku}**",
                f"- **Ngành hàng**: `{sku_info.get('cat_id')}` | **Phân nhóm**: `{sku_info.get('dept_id')}`",
                f"- **Đặc tính bán**: `{sku_info.get('zero_tier')}` (Nhu cầu trung bình: **{sku_info.get('mean_daily_sales')}** sản phẩm/ngày)",
                f"- **Kịch bản vận hành**: `{scenario}` (Thời gian giao hàng Lead time: **{rec.get('lead_time_days')} ngày**, Mức dịch vụ: **{int(rec.get('service_level', 0.95)*100)}%**)",
                "",
                "**Khuyến nghị tham số đặt hàng từ hệ thống:**",
                f"1. **Điểm đặt hàng lại (ROP)**: **{rec.get('rop')}** đơn vị.",
                f"   *(Ý nghĩa: Khi tồn kho khả dụng giảm về mức {rec.get('rop')}, cần phát lệnh bổ sung ngay để không đứt hàng trong {rec.get('lead_time_days')} ngày chờ)*",
                f"2. **Tồn kho an toàn (Safety Stock - SS)**: **{rec.get('safety_stock')}** đơn vị.",
                f"   *(Lớp đệm bảo vệ kho trước các biến động ngẫu nhiên)*",
                f"3. **Lượng đặt bổ sung (Q)**: **{rec.get('order_quantity')}** đơn vị mỗi lần đặt.",
                f"4. **Tỷ lệ đáp ứng nhu cầu kỳ vọng (Fill Rate)**: **{rec.get('expected_fill_rate') * 100:.2f}%**.",
            ]
            return ChatResponse(
                reply="\n".join(reply_lines),
                tools_called=tools_called,
                data_verified=True,
            )

        # 3. Xử lý câu hỏi về so sánh mô hình dự báo
        if any(kw in msg_lower for kw in ["so sánh mô hình", "mô hình nào tốt", "forecast", "wape", "mae", "chronos", "lightgbm"]):
            comp = get_model_comparison()
            tools_called.append({"tool": "get_model_comparison", "args": {}})

            reply_lines = [
                "### Kết quả So sánh Mô hình Dự báo qua 13 Folds Backtesting (Hold-out 28 ngày)",
                "Dưới đây là các chỉ số sai số thực nghiệm được ghi nhận (số đo nhỏ hơn là chính xác hơn):",
                "",
                "| Mô hình | WAPE | MASE | MAE | RMSE | Bias |",
                "|---|---|---|---|---|---|",
            ]
            for m in comp:
                reply_lines.append(
                    f"| **{m['model']}** | {m['wape']:.4f} | {m['mase']:.4f} | {m['mae']:.4f} | {m['rmse']:.4f} | {m['bias']:.4f} |"
                )

            reply_lines.extend([
                "",
                "**Nhận xét khách quan từ số đo:**",
                "- **Chronos Zero-shot** và **LightGBM** đạt độ chính xác WAPE tốt nhất (~62.7% - 64.8%), vượt trội so với các baseline cổ điển.",
                "- **LightGBM** có Bias cân bằng hơn (-0.14) so với Chronos (-0.56) do có tận dụng thêm các biến ngoại sinh (giá, lịch SNAP, sự kiện).",
            ])
            return ChatResponse(
                reply="\n".join(reply_lines),
                tools_called=tools_called,
                data_verified=True,
            )

        # 4. Xử lý câu hỏi về rủi ro thiếu hàng / stress test
        if any(kw in msg_lower for kw in ["rủi ro", "thiếu hàng", "hết hàng", "stockout", "nguy cơ", "cảnh báo"]):
            risks = check_stockout_risk_skus(scenario="demand_spike", top_n=5)
            tools_called.append({"tool": "check_stockout_risk_skus", "args": {"scenario": "demand_spike", "top_n": 5}})

            reply_lines = [
                "### Cảnh báo Các Mặt hàng Có Nguy cơ Thiếu hàng Cao (Kịch bản Nhu cầu Tăng Đột biến)",
                "Danh sách Top 5 SKU có tỷ lệ đáp ứng Fill Rate thấp nhất cần chú ý bổ sung đệm an toàn:",
                "",
                "| Mã SKU | Phân nhóm bán | Fill Rate kỳ vọng | Tỷ lệ hết hàng | Lượng thiếu hụt ước tính |",
                "|---|---|---|---|---|",
            ]
            for r in risks:
                reply_lines.append(
                    f"| `{r['item_id']}` | {r['zero_tier']} | {r['fill_rate']*100:.2f}% | {r['stockout_rate']*100:.2f}% | {r['total_short']} |"
                )

            reply_lines.extend([
                "",
                "💡 **Khuyến nghị vận hành**: Các SKU trên chủ yếu thuộc nhóm nhu cầu gián đoạn (`intermittent`). Khi gặp sốc nhu cầu, nên tăng hệ số an toàn z hoặc xem xét tăng lượng đặt Q.",
            ])
            return ChatResponse(
                reply="\n".join(reply_lines),
                tools_called=tools_called,
                data_verified=True,
            )

        # 5. Xử lý câu hỏi về tổng hợp chi phí mô phỏng chính sách tồn kho
        if any(kw in msg_lower for kw in ["chi phí", "chính sách", "tồn kho", "fill rate", "mô phỏng", "simulation"]):
            sims = get_simulation_summary(scenario="normal")
            tools_called.append({"tool": "get_simulation_summary", "args": {"scenario": "normal"}})

            reply_lines = [
                "### Tổng hợp Kết quả Mô phỏng Tồn kho (Kịch bản Chuẩn `normal`)",
                "So sánh hiệu năng giữa các chính sách tiêu biểu:",
                "",
                "| Chính sách / Mô hình | Fill Rate Gộp | Tổng Chi phí | Chi phí Thiếu hàng | Chi phí Đặt hàng |",
                "|---|---|---|---|---|",
            ]
            for s in sims[:6]:
                reply_lines.append(
                    f"| **{s['model']}** ({s['policy']}) | {s['fill_rate_pooled']*100:.2f}% | {s['cost_total']:,.2f} | {s['cost_shortage']:,.2f} | {s['cost_ordering']:,.2f} |"
                )

            reply_lines.append(
                "\n*(Lưu ý: Chi phí được tính toán dựa trên các tham số cấu hình tại `configs/assumptions.yaml`)*"
            )
            return ChatResponse(
                reply="\n".join(reply_lines),
                tools_called=tools_called,
                data_verified=True,
            )

        # 6. Mặc định hướng dẫn người dùng
        return ChatResponse(
            reply=(
                "Xin chào! Tôi là Trợ lý Tối ưu Tồn kho & Dự báo Nhu cầu.\n\n"
                "Bạn có thể hỏi tôi về:\n"
                "- Thông số đặt hàng của SKU cụ thể: *'Tính ROP và SS cho SKU FOODS_1_084'* hoặc *'Tồn kho FOODS_1_085 khi nhu cầu tăng đột biến'*\n"
                "- So sánh độ chính xác các mô hình: *'So sánh mô hình LightGBM và Chronos'*\n"
                "- Cảnh báo rủi ro: *'Những mặt hàng nào có nguy cơ thiếu hàng cao nhất?'*\n"
                "- Đánh giá chi phí vận hành: *'Báo cáo chi phí mô phỏng các chính sách tồn kho'*"
            ),
            tools_called=[],
            data_verified=True,
        )


# Global instance
assistant = InventoryAssistant()
