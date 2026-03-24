import { BaseAgent, AgentContext } from "./BaseAgent";
import { logIssue } from "../core-engine/state-manager";

export class NetworkHealthAgent extends BaseAgent {
  constructor() {
    super("NetworkHealthAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return true; // Always active
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;

    console.log("🛠 NetworkHealthAgent monitoring traffic...");

    page.on("response", async (response: any) => {
      const status = response.status();
      const url = response.url();

      if (status >= 400) {
        logIssue(state, {
          type: "network",
          severity: status >= 500 ? "High" : "Medium",
          module: "Network",
          url,
          message: `HTTP ${status}: Failed to load resource`,
          details: { method: response.request().method() },
          timestamp: new Date().toISOString(),
        });
      }

      // Check for slow responses
      const request = response.request();
      const timing = request.timing();
      if (timing && timing.responseEnd > 2000) {
        logIssue(state, {
          type: "network",
          severity: "Low",
          module: "Network",
          url,
          message: `Slow Response: ${timing.responseEnd.toFixed(0)}ms`,
          timestamp: new Date().toISOString(),
        });
      }
    });
  }
}
