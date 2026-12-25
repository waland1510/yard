/** Things only one world needs, each fetched once and only by its players. */
export function arrivals<T>(fetchers: Partial<Record<string, () => Promise<T>>>, complaint: string) {
  const arrived = new Map<string, T | null>();
  const underway = new Map<string, Promise<void>>();

  async function fetchOnce(theme: string, fetcher: () => Promise<T>) {
    try {
      arrived.set(theme, await fetcher());
    } catch (error) {
      console.error(complaint, theme, error);
      arrived.set(theme, null);
    }
  }

  return {
    /** False while there is still something to fetch. London's things are always here. */
    has: (theme: string) => !fetchers[theme] || arrived.has(theme),
    get: (theme: string) => arrived.get(theme) ?? null,
    /** Always settles, even when the download fails. */
    load: (theme: string): Promise<void> => {
      const fetcher = fetchers[theme];
      if (!fetcher) return Promise.resolve();
      const loading = underway.get(theme) ?? fetchOnce(theme, fetcher);
      underway.set(theme, loading);
      return loading;
    },
  };
}
