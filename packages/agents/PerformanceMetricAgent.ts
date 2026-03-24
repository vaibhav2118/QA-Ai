import { BaseAgent, AgentContext } from "./BaseAgent";
import { logIssue } from "../core-engine/state-manager";

export class PerformanceMetricAgent extends BaseAgent {
  constructor() {
    super("PerformanceMetricAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return true;
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;

    console.log("🛠 PerformanceMetricAgent capturing timing data...");

    const metrics = await page.evaluate(() => {
      const timing = window.performance.timing;
      return {
        loadTime: timing.loadEventEnd - timing.navigationStart,
        ttfb: timing.responseStart - timing.navigationStart,
        domContent: timing.domContentLoadedEventEnd - timing.navigationStart,
      };
    });

    if (metrics.loadTime > 0) {
      logIssue(state, {
        type: "performance",
        severity: metrics.loadTime > 3000 ? "Medium" : "Low",
        module: "Performance",
        url: page.url(),
        message: `Performance Metrics: Load: ${metrics.loadTime}ms, TTFB: ${metrics.ttfb}ms, DOM: ${metrics.domContent}ms`,
        details: metrics,
        timestamp: new Date().toISOString(),
      });
      
      // Update global metrics
      state.metrics.avgLoadTime = (state.metrics.avgLoadTime + metrics.loadTime) / 2;
    }
  }
}
