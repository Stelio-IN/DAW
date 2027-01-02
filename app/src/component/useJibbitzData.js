import { useCallback, useEffect, useState } from "react";
import { jibbitzApi } from "../services/jibbitzAdmin";

// Carrega um recurso da gestão de jibbitz; reload() volta a pedir os dados sem limpar o ecrã.
export function useJibbitzData(path) {
  const [state, setState] = useState({ path: null, data: null, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    jibbitzApi(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setState({ path, data, error: "" }); })
      .catch(error => {
        if (controller.signal.aborted) return;
        console.error(error);
        setState(previous => ({ path, data: previous.path === path ? previous.data : null, error: error.message }));
      });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion(value => value + 1), []);
  const current = state.path === path;
  return { data: current ? state.data : null, error: current ? state.error : "", reload };
}
