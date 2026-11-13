import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import { useAsync } from "../hooks";
import { Callout, Card, ErrorBox, Loading, Pill } from "../components/ui";
import type { AskResponse, ToolCallTrace } from "../types";

const SUGGESTIONS = [
  "ROP và Q của FOODS_1_067 với chính sách baseline ở fold 0 là bao nhiêu?",
  "Chính sách nào có tổng chi phí thấp nhất trong kịch bản cơ sở?",
  "So sánh WAPE của LightGBM và Chronos_Bolt.",
  "Giả định lead time và service level đang dùng là gì?",
  "Vì sao Chronos_Bolt không dùng được chính sách quantile?",
  "Nhóm SKU intermittent có fill rate bao nhiêu?",
];

function statusTone(status: string): "ok" | "warn" | "bad" | "neutral" {
  if (status === "ok") return "ok";
  if (status === "no_data") return "warn";
  if (status === "invalid_argument") return "bad";
  return "neutral";
}

function ToolTraceItem({ call }: { call: ToolCallTrace }) {
  return (
    <li className="trace-item">
      <div className="trace-head">
        <code>{call.tool}</code>
        <Pill tone={statusTone(call.status)}>{call.status}</Pill>
      </div>
      <pre>{JSON.stringify(call.arguments, null, 2)}</pre>
      {call.reason && <p className="small muted">{call.reason}</p>}
    </li>
  );
}

export function AssistantPage() {
  const status = useAsync(() => api.assistantStatus(), []);
  const [question, setQuestion] = useState(SUGGESTIONS[0]);
  const [result, setResult] = useState<AskResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

  // Câu trả lời nằm dưới form; tự cuộn xuống để người dùng không tưởng là không có phản hồi.
  useEffect(() => {
    if (loading || result || error) {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, result, error]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(null);
    try {
      const answer = await api.ask(text);
      setResult(answer);
    } catch (cause) {
      setResult(null);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }

  const configured = status.data?.configured;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Phase 6</p>
          <h1>Trợ lý LLM</h1>
          <p className="muted">
            Trợ lý chỉ diễn giải số liệu do backend tính. Mọi con số hiển thị
            đều đi kèm trace tool bên dưới.
          </p>
        </div>
        <Pill tone={configured ? "ok" : "warn"}>
          {configured
            ? `${status.data?.provider} · ${status.data?.model}`
            : "Chưa cấu hình API key"}
        </Pill>
      </header>

      {status.data && !configured && (
        <Callout tone="warn" title="Chưa có API key">
          Đặt <code>GEMINI_API_KEY</code> trong file <code>.env</code> ở thư mục
          gốc repo, khởi động lại backend, rồi tải lại trang. Xem{" "}
          <code>docs/LLM.md</code>.
        </Callout>
      )}

      <Card title="Đặt câu hỏi">
        <form onSubmit={submit} className="ask-form">
          <textarea
            rows={3}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ví dụ: ROP của FOODS_1_067 ở fold 0 là bao nhiêu?"
            maxLength={2000}
          />
          <div className="ask-actions">
            <span className="muted small">
              {question.trim().length}/2000 ký tự
            </span>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !question.trim() || configured === false}
            >
              {loading ? "Đang hỏi…" : "Gửi câu hỏi"}
            </button>
          </div>
        </form>

        <div className="suggestions">
          {SUGGESTIONS.map((text) => (
            <button
              key={text}
              type="button"
              className="chip"
              onClick={() => setQuestion(text)}
            >
              {text}
            </button>
          ))}
        </div>
      </Card>

      <div ref={feedbackRef} aria-live="polite">
        {loading && (
          <Card>
            <Loading label="LLM đang gọi tool và tổng hợp câu trả lời…" />
          </Card>
        )}

        {error && (
          <Card title="Không nhận được câu trả lời">
            <ErrorBox message={error} />
            <p className="muted small">
              Nếu lỗi là quota (429) hoặc quá tải (503), thử lại sau hoặc đổi model
              bằng biến môi trường <code>GEMINI_MODEL</code>.
            </p>
          </Card>
        )}

        {result && (
          <Card
            title="Câu trả lời"
            actions={
              <Pill tone={result.grounded ? "ok" : "warn"}>
                {result.grounded ? "Có số liệu từ tool" : "Không có số liệu"}
              </Pill>
            }
          >
            <div className="answer">{result.answer}</div>
            <div className="chip-row">
              <Pill tone="neutral">{result.rounds} lượt model</Pill>
              <Pill tone="neutral">{result.model}</Pill>
              {typeof result.usage?.total_tokens === "number" && (
                <Pill tone="neutral">{result.usage.total_tokens} token</Pill>
              )}
            </div>

            <h3 className="trace-title">Tool trace</h3>
            {result.tool_calls.length === 0 ? (
              <p className="muted small">
                Model trả lời mà không gọi tool — câu trả lời này không có số liệu
                backend, hãy kiểm tra lại.
              </p>
            ) : (
              <ol className="trace-list">
                {result.tool_calls.map((call, index) => (
                  <ToolTraceItem key={`${call.tool}-${index}`} call={call} />
                ))}
              </ol>
            )}
          </Card>
        )}
      </div>

      <Callout tone="info" title="Cách hệ thống chống bịa số">
        Backend gọi tool để lấy số từ <code>results/</code>. Nếu mọi tool đều
        báo không có dữ liệu, câu trả lời bị thay bằng thông báo cố định — kể cả
        khi model cố viết số. Trace ở trên cho phép kiểm chứng từng bước.
      </Callout>
    </div>
  );
}
