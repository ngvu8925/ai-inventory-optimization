import { useEffect, useMemo, useState } from "react";

interface AsyncState<T> {
  data?: T;
  error?: string;
  loading: boolean;
}

/**
 * Hook tải dữ liệu đơn giản: tự hủy khi unmount, có hàm reload.
 * `fn` không cần đưa vào deps — truyền các giá trị phụ thuộc qua `deps`.
 */
export function useAsync<T>(
  fn: () => Promise<T>,
  deps: unknown[],
): AsyncState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncState<T>>({ loading: true });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setState({ loading: true });
    fn()
      .then((data) => {
        if (alive) setState({ data, loading: false });
      })
      .catch((error: unknown) => {
        if (alive) {
          setState({
            error: error instanceof Error ? error.message : String(error),
            loading: false,
          });
        }
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useMemo(() => () => setNonce((value) => value + 1), []);
  return { ...state, reload };
}
