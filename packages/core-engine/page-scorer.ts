import { detectRisk } from "./risk-engine";

export function scoreUrl(url: string, visitCount = 0): number {
  let score = 0;

  if (url.includes("login")) score += 50;
  if (url.includes("signup")) score += 40;
  if (url.includes("register")) score += 40;
  if (url.includes("checkout")) score += 60;
  if (url.includes("cart")) score += 50;
  if (url.includes("admin")) score += 80;
  if (url.includes("product")) score += 30;
  if (url.includes("category")) score += 20;

  // Add Risk Factor
  score += detectRisk(url);

  // Penalize repeated visits
  score -= visitCount * 15;

  // slight randomness
  score += Math.floor(Math.random() * 10);

  return score;
}
