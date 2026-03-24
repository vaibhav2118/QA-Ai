export function detectRisk(url: string): number {
  if (url.includes("login")) return 70;
  if (url.includes("checkout")) return 80;
  if (url.includes("payment")) return 90;
  if (url.includes("admin")) return 100;
  return 10;
}
