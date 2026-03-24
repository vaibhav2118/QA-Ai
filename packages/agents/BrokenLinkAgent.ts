import { BaseAgent, AgentContext } from "./BaseAgent";
import { logIssue } from "../core-engine/state-manager";

export class BrokenLinkAgent extends BaseAgent {
  constructor() {
    super("BrokenLinkAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return context.visitedUrls.size > 10; // run only after some exploration
  }

  async execute(context: any): Promise<void> {
    const { page, baseUrl, state } = context;
    const baseHost = new URL(baseUrl).hostname;

    console.log("🔗 Checking for broken links (Filtered)...");

    const links = await page.$$eval("a", (anchors: any[]) =>
      anchors.map(a => (a as HTMLAnchorElement).href)
    );

    const filteredLinks = links.filter((link: string) => {
      if (!link || link.startsWith("mailto:") || link.startsWith("tel:") || link === "#") return false;
      
      const socialDomains = ["facebook.com", "twitter.com", "linkedin.com", "instagram.com", "youtube.com"];
      if (socialDomains.some(d => link.includes(d))) return false;
      
      return true;
    });

    for (const link of filteredLinks.slice(0, 15)) { 
      try {
        const url = new URL(link);
        const isInternal = url.hostname === baseHost;
        
        console.log(`  [Check] ${isInternal ? "Internal" : "External"}: ${link}`);
        
        const response = await page.goto(link, { timeout: 15000, waitUntil: "domcontentloaded" });
        if (!response || response.status() >= 400) {
          console.log(`❌ Broken link detected: ${link} (Status: ${response?.status() || "Timeout"})`);
          logIssue(context.state, {
            type: "broken-link",
            severity: "High",
            module: "Navigation",
            url: link,
            message: `Broken link: ${response?.status() || "Timeout"}`,
            timestamp: new Date().toISOString()
          });
        }
      } catch (err: any) {
        console.log(`❌ Error loading link: ${link} (${err.message})`);
        logIssue(context.state, {
          type: "broken-link",
          severity: "Medium",
          module: "Navigation",
          url: link,
          message: `Failed to load link: ${err.message}`,
          timestamp: new Date().toISOString()
        });
      }
    }
  }
}
