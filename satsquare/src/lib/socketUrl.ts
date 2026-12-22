const DEFAULT_URL = "http://localhost:5157";

export const isLoopback = (hostname: string) => ["localhost", "127.0.0.1", "[::1]"].includes(hostname);

/**
 * Address of the game server as seen from this browser. "localhost" means the
 * player's own machine, so on another device it is replaced by the host name
 * the page was opened with.
 */
export function socketUrl(configured: string | undefined, page: { protocol: string; hostname: string }): string {
  const url = configured || DEFAULT_URL;
  const { hostname, port } = new URL(url);
  if (!isLoopback(hostname) || isLoopback(page.hostname)) return url;
  return `${page.protocol}//${page.hostname}${port ? `:${port}` : ""}`;
}
