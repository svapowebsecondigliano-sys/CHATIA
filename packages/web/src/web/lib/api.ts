import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppRouterClient } from "../../api";

export const ADMIN_KEY = "comparasvapo-admin-password";

export function getAdminPassword() {
  try {
    return localStorage.getItem(ADMIN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setAdminPassword(value: string) {
  try {
    if (value) localStorage.setItem(ADMIN_KEY, value);
    else localStorage.removeItem(ADMIN_KEY);
  } catch {
    // storage non disponibile (iframe con cookie bloccati)
  }
}

const link = new RPCLink({
  url: `${window.location.origin}/api/rpc`,
  headers: () => {
    const password = getAdminPassword();
    return password ? { "x-admin-password": password } : {};
  },
});

/** Direct typed client: await client.ping() */
export const client: AppRouterClient = createORPCClient(link);

/** TanStack Query helpers: useQuery(orpc.ping.queryOptions()) */
export const orpc = createTanstackQueryUtils(client);
