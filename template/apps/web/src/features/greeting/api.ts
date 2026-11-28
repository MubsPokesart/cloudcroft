import { apiClient, type Greeting } from "../../api/client.ts";
import { readOk } from "../../api/query.ts";

export type { Greeting };

export interface GreetingApi {
  readonly get: (name: string, signal: AbortSignal) => Promise<Greeting>;
  readonly create: (name: string) => Promise<Greeting>;
}

export const greetingApi: GreetingApi = {
  get: (name, signal) =>
    readOk(apiClient.api.greetings.$get({ query: { name } }, { init: { signal } })),
  create: (name) => readOk(apiClient.api.greetings.$post({ json: { name } })),
};
