import { useCallback, useEffect, useState } from "react";

/** Loads a list from the API. The rows stay on screen while they are reloaded. */
export function useList<T>(endpoint: string) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error();
      setRows(await response.json());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [endpoint]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { rows, failed, reload };
}
