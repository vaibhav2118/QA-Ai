import { agentRegistry } from "../agents";
import { QAState } from "./state-manager";

function shuffle(array: any[]) {
  return array.sort(() => Math.random() - 0.5);
}

export function selectAgents(context: any, state: QAState) {
  let selected = agentRegistry.filter(agent =>
    agent.shouldActivate(context)
  );

  // Avoid repeating same agent too often
  if (state.actionsTaken.length >= 2) {
    const lastTwo = state.actionsTaken.slice(-2);
    selected = selected.filter(agent => !lastTwo.includes(agent.name));
  }

  // LLM Influence (using structured PageAIReasoning)
  if (context.aiReasoning) {
    const { recommended_agents, strategy_to_use } = context.aiReasoning;

    if (strategy_to_use) {
      console.log(`🤖 AI switching strategy to: ${strategy_to_use.toUpperCase()}`);
      state.strategy = strategy_to_use;
    }

    if (recommended_agents && recommended_agents.length > 0) {
      // Prioritize recommended agents
      selected = selected.sort((a, b) => {
        const aRecommended = recommended_agents.includes(a.name);
        const bRecommended = recommended_agents.includes(b.name);
        if (aRecommended && !bRecommended) return -1;
        if (!aRecommended && bRecommended) return 1;
        return 0;
      });
    }
  }

  return shuffle(selected);
}
