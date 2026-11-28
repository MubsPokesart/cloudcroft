export function send(url: URL): Promise<Response> {
  return fetch(url);
}
