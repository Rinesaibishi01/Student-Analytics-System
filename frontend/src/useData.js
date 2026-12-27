import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "./api";

// Merr të dhëna nga API-ja: { data, error, loading, reload }
export default function useData(url, initial) {
  const [state, setState] = useState({ data: initial, error: "", loading: true });
  const reload = useCallback(
    () => api.get(url)
      .then((res) => setState({ data: res.data, error: "", loading: false }))
      .catch((err) => setState((old) => ({ ...old, error: errorMessage(err), loading: false }))),
    [url],
  );
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
