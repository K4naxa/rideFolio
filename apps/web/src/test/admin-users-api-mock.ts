import { vi } from "vitest";
import { AxiosError, type AxiosResponse } from "axios";
import type { AdminBenefitCampaign, AdminUserDetail, AdminUserList } from "@repo/validation";
import { api } from "@/lib/api.ts";

/** A rejection shaped like axios's, so `isResourceUnavailableError` sees the status. */
export function httpError(status: number) {
  return new AxiosError(`Request failed with status code ${status}`, "ERR_BAD_REQUEST", undefined, undefined, {
    status,
  } as AxiosResponse);
}

type Reply<T> = T | Error | Promise<never>;

const respond = <T>(reply: Reply<T>) =>
  reply instanceof Promise ? reply : reply instanceof Error ? Promise.reject(reply) : Promise.resolve({ data: reply });

/**
 * Stubs the axios GET layer `fetchApi` sits on, so the REAL admin-user queries
 * resolve against it. `list` answers `/admin/users`; `detail` answers
 * `/admin/users/:id` and may be a function of the id; `campaigns` answers
 * `/admin/users/:id/campaigns`. Any of them may be an Error (see `httpError`)
 * or a never-settling promise to hold the query pending.
 *
 * Browser-project (`.spec.ts`) only: it reaches for the axios client.
 */
export function mockAdminUsersApi({
  list = { items: [], total: 0, plans: [] },
  detail = httpError(404),
  campaigns = [],
}: {
  list?: Reply<AdminUserList>;
  detail?: Reply<AdminUserDetail> | ((userId: string) => Reply<AdminUserDetail>);
  campaigns?: Reply<AdminBenefitCampaign[]>;
} = {}) {
  return vi.spyOn(api, "get").mockImplementation((url: string) => {
    if (url === "/admin/users") return respond(list);
    if (url.endsWith("/campaigns")) return respond(campaigns);
    const match = /^\/admin\/users\/(.+)$/.exec(url);
    if (match) {
      const id = decodeURIComponent(match[1]!);
      return respond(typeof detail === "function" ? detail(id) : detail);
    }
    return Promise.resolve({ data: [] });
  });
}
