// Định dạng hiển thị theo tiếng Việt. Chỉ trình bày, không tính toán nghiệp vụ.

const numberFormat = (digits: number) =>
  new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export function fmtNum(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return numberFormat(digits).format(value);
}

export function fmtInt(value: number | null | undefined): string {
  return fmtNum(value, 0);
}

/** Giá trị 0..1 → phần trăm. */
export function fmtPct(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined) return "—";
  return `${numberFormat(digits).format(value * 100)}%`;
}

export function fmtDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

export function fmtSignedPct(value: number, digits = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${numberFormat(digits).format(value)}%`;
}

/** Nhãn "Model · policy" cho bảng/biểu đồ. */
export function policyLabel(model: string, policy: string): string {
  return `${model} · ${policy}`;
}
