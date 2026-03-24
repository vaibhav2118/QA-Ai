import { BaseAgent, AgentContext } from "./BaseAgent";
import { logIssue } from "../core-engine/state-manager";

export class BrokenMediaAgent extends BaseAgent {
  constructor() {
    super("BrokenMediaAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return true;
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;

    console.log("🛠 BrokenMediaAgent checking assets...");

    const brokenImages = await page.evaluate(() => {
      const images = Array.from(document.querySelectorAll("img"));
      return images
        .filter(img => !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0)
        .map(img => img.src);
    });

    for (const src of brokenImages) {
      logIssue(state, {
        type: "media",
        severity: "Medium",
        module: "Media",
        url: src,
        message: "Broken image detected (0px dimensions or failed load)",
        timestamp: new Date().toISOString(),
      });
    }
  }
}
