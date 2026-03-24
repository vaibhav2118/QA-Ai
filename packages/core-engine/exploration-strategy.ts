export type Strategy = "aggressive" | "balanced" | "surface";

export function getMaxDepth(strategy: Strategy): number {
  switch(strategy) {
    case "aggressive": return 10;
    case "balanced": return 5;
    case "surface": return 2;
    default: return 5;
  }
}
