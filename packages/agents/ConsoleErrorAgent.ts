import { BaseAgent, AgentContext } from "./BaseAgent";
import { logIssue } from "../core-engine/state-manager";

export class ConsoleErrorAgent extends BaseAgent {
  constructor() {
    super("ConsoleErrorAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return true; // Always active to monitor logs
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;

    console.log("🛠 ConsoleErrorAgent attached. Monitoring for JS errors...");

    page.on("console", (msg: any) => {
      if (msg.type() === "error") {
        logIssue(state, {
          type: "console",
          severity: "Medium",
          module: "Console",
          url: page.url(),
          message: `Console Error: ${msg.text()}`,
          timestamp: new Date().toISOString(),
        });
      }
    });

    page.on("pageerror", (error: Error) => {
      logIssue(state, {
        type: "console",
        severity: "High",
        module: "Console",
        url: page.url(),
        message: `Unhandled Exception: ${error.message}`,
        details: { stack: error.stack },
        timestamp: new Date().toISOString(),
      });
    });
  }
}
