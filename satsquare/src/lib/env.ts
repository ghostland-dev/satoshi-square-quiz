/** True in the static GitHub Pages build, where no server is available. */
export const STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Prefixes a file of `public/` with the path the site is served from. */
export const asset = (path: string) => `${BASE_PATH}${path}`;
