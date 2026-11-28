export async function loadDev(): Promise<string> {
  const { Showcase } = await import("../dev/showcase.ts");
  return Showcase;
}
