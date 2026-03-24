import { agentRegistry } from "../agents";
import { QAState } from "./state-manager";

export async function runAgents(context: any, state: QAState) {
  const { browser, page: mainPage } = context;
  const currentUrl = mainPage.url();
  const activeAgents = agentRegistry.filter(agent => agent.shouldActivate(context));
  
  console.log(`🚀 Executing ${activeAgents.length} agents in parallel (Isolated Contexts)...`);

  const agentPromises = activeAgents.map(async agent => {
    let agentContext = null;
    try {
      console.log(`  [Parallel Start] ${agent.getName()}`);
      
      // Stage 14: Isolated Browser Context per Agent
      agentContext = await browser.newContext();
      const agentPage = await agentContext.newPage();
      
      // Synchronize to current URL
      await agentPage.goto(currentUrl, { waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => {});

      const isolatedContext = { ...context, page: agentPage };

      // Stage 13: Per-agent timeout protection (120s for deep agents)
      return await Promise.race([
        agent.execute(isolatedContext),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Agent Timeout (120s)")), 120000))
      ]);
    } catch (error: any) {
      console.error(`  [Agent Failed] ${agent.getName()}: ${error.message}`);
    } finally {
      if (agentContext) await agentContext.close();
      console.log(`  [Parallel End] ${agent.getName()}`);
    }
  });

  await Promise.allSettled(agentPromises);
}
