#!/usr/bin/env node
/**
 * Prepares the local LNbits started by docker-compose.lnbits.yml.
 *
 * It creates the admin account, a prize wallet filled with test sats and a
 * player wallet, then prints the keys. The compose file uses LNbits' FakeWallet
 * funding source, so none of these sats exist on the Lightning Network.
 */
const BASE = (process.env.LNBITS_URL || "http://localhost:5055").replace(/\/+$/, "");
const FUNDS = Number(process.env.PRIZE_FUNDS || 100_000);
const ADMIN = { username: "satsquare", password: "satsquare-dev" };

if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error("This script only runs against a local LNbits.");
  process.exit(1);
}

async function call(method, path, body, token) {
  const response = await fetch(BASE + path, {
    method,
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${method} ${path}: ${data.detail || response.status}`);
  return data;
}

/** The container needs a few seconds before it answers. */
async function waitUntilReady() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const ready = await fetch(`${BASE}/api/v1/health`).then((response) => response.ok, () => false);
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`LNbits did not answer at ${BASE}`);
}

async function adminToken() {
  try {
    const created = await call("PUT", "/api/v1/auth/first_install", {
      ...ADMIN,
      password_repeat: ADMIN.password,
    });
    return created.access_token;
  } catch {
    return (await call("POST", "/api/v1/auth", ADMIN)).access_token;
  }
}

async function createWallet(name) {
  const username = `${name}_${Date.now().toString(36)}`;
  const password = "satsquare-dev";
  const { access_token: token } = await call("POST", "/api/v1/auth/register", {
    username,
    password,
    password_repeat: password,
  });
  const [wallet] = await call("GET", "/api/v1/wallets", null, token);
  return { username, password, ...wallet };
}

await waitUntilReady();
const admin = await adminToken();
await call("PATCH", "/admin/api/v1/settings", { lnbits_allow_new_accounts: true }, admin);
const prize = await createWallet("prizes");
const player = await createWallet("player");
await call("PUT", "/users/api/v1/balance", { id: prize.id, amount: FUNDS }, admin);

console.log(`LNbits is ready at ${BASE}, with test sats only.

Server settings (.env.local):
LNBITS_URL=${BASE}
LNBITS_PRIZE_ADMIN_KEY=${prize.adminkey}

Prize wallet, ${FUNDS} test sats
  Admin key:   ${prize.adminkey}

Player wallet
  Login:       ${player.username} / ${player.password}
  Invoice key: ${player.inkey}
  Admin key:   ${player.adminkey}`);
