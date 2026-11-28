/** A greeting as the UI shows it. */
export interface Greeting {
  readonly message: string;
  readonly name: string;
}

export interface GreetingApi {
  readonly get: (name: string, signal: AbortSignal) => Promise<Greeting>;
  readonly create: (name: string) => Promise<Greeting>;
}

function greet(name: string): Promise<Greeting> {
  const trimmed = name.trim();
  return Promise.resolve({ message: `Hello, ${trimmed}!`, name: trimmed });
}

/**
 * Web-only scaffold: greetings are computed in the browser. When a backend appears, call it from a
 * typed client in `apps/web/src/api/` and keep this interface so `GreetingCard` stays unchanged.
 */
export const greetingApi: GreetingApi = {
  get: (name) => greet(name),
  create: (name) => greet(name),
};
