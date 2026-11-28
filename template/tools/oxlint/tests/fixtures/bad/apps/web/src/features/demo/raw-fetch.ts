export function loadGreeting(): Promise<Response> {
  return fetch("https://example.com/greeting");
}
