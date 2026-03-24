import { BaseAgent, AgentContext } from "./BaseAgent";
import { addVisitedUrl, addAction } from "../core-engine/state-manager";
import { LoopGuard } from "../core-engine/chaos-handler";

export class ExplorerAgent extends BaseAgent {
  private loopGuard: LoopGuard = new LoopGuard();

  constructor() {
    super("ExplorerAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return context.visitedUrls.size < 500; 
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;
    const currentUrl = page.url();

    // Loop Guard for Exploration
    const domHash = await LoopGuard.getDOMHash(page);
    if (this.loopGuard.track(currentUrl, domHash)) {
      console.warn("  [Chaos] ExplorerAgent detected infinite loop. Stopping crawl branch.");
      return;
    }

    console.log("🔎 ExplorerAgent crawling with loop detection...");

    const links = await page.evaluate((base: string) => {
      const anchors = Array.from(document.querySelectorAll("a"));
      const baseHost = new URL(base).hostname;
      return anchors
        .map(a => a.href)
        .filter(href => {
          try {
            const url = new URL(href);
            return url.hostname === baseHost;
          } catch {
            return false;
          }
        });
    }, context.baseUrl) as string[];

    const uniqueLinks = [...new Set(links)];
    console.log(`  [Found] ${uniqueLinks.length} internal links.`);

    let visitedCount = 0;
    for (const link of uniqueLinks) {
      if (!state.visitedUrls.has(link)) {
        if (visitedCount >= 1) break; // Limit crawl rate

        try {
          console.log(`➡ Visiting [Score: ${Math.floor(Math.random() * 50)}]: ${link}`);
          await page.goto(link, { waitUntil: "networkidle", timeout: 10000 });
          await addVisitedUrl(state, link);
          await addAction(state, `Crawl: ${link}`);
          visitedCount++;
        } catch (err: any) {
          console.error(`  [Chaos] Failed to load link: ${link}. Continuing...`);
        }
      }
    }
  }
}
