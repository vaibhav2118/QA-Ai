import { QAState } from "./state-manager";

export function calculateCoverage(visited: Set<string>, maxLimit: number) {
  const coverage = (visited.size / maxLimit) * 100;
  return Math.min(coverage, 100);
}

export function calculateCompositeCoverage(state: QAState, maxUrls: number = 200) {
  const pageScore = Math.min((state.visitedUrls.size / maxUrls) * 100, 100);
  
  // interactionScore: avg 10 interactions per page is "good"
  const expectedInteractions = state.visitedUrls.size * 5; 
  const interactionScore = expectedInteractions > 0 
    ? Math.min((state.metrics.totalInteractions / expectedInteractions) * 100, 100)
    : 0;

  // formScore: percentage of found forms actually tested
  const formScore = state.metrics.totalFormsFound > 0 
    ? (state.metrics.formsTested / state.metrics.totalFormsFound) * 100
    : 100; // No forms = perfect score for forms

  // flowScore: depth normalized to 5 (standard multi-step flow)
  const flowScore = Math.min((state.metrics.maxFlowDepth / 5) * 100, 100);

  // weighted composite
  const composite = (
    (pageScore * 0.4) + 
    (interactionScore * 0.2) + 
    (formScore * 0.2) + 
    (flowScore * 0.2)
  );

  return {
    composite: Math.min(composite, 100),
    breakdown: {
      pages: pageScore,
      interactions: interactionScore,
      forms: formScore,
      flow: flowScore
    }
  };
}
