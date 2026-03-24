import { chromium, Page } from "playwright";
import { QAState, InteractionStep } from "./state-manager";

export class ReplayRunner {
  static async runTrace(state: QAState) {
    if (state.interactionTimeline.length === 0) {
      console.log("No interaction timeline to replay.");
      return;
    }

    console.log(`\n===========================================`);
    console.log(`🔄 [Replay Engine] Starting Deterministic Trace...`);
    console.log(`===========================================\n`);

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // 1. Initial Navigation
      const firstStep = state.interactionTimeline[0];
      console.log(`[Replay] Navigating to origin: ${firstStep.url}`);
      await page.goto(firstStep.url, { waitUntil: "domcontentloaded", timeout: 30000 }).catch(() => {});

      // 2. Replay all recorded steps
      for (let i = 0; i < state.interactionTimeline.length; i++) {
        const step = state.interactionTimeline[i];
        console.log(`[Replay Step ${i + 1}/${state.interactionTimeline.length}] ${step.actionType.toUpperCase()} on: ${step.selector}`);
        
        try {
          // Wait for DOM to settle and element to be actionable
          await page.waitForLoadState("domcontentloaded").catch(() => {});
          const el = await page.$(step.selector);

          if (!el) {
            console.warn(`⚠️ [Replay Warning] Element not found: ${step.selector}. Moving to next step.`);
            continue;
          }

          if (step.actionType === "click" || step.actionType === "submit") {
            await el.scrollIntoViewIfNeeded().catch(() => {});
            await page.waitForTimeout(500); // Simulate human speed
            await el.click().catch((err: any) => console.log(`   └ Click failed: ${err.message}`));
          } 
          
          else if (step.actionType === "fill") {
            await el.scrollIntoViewIfNeeded().catch(() => {});
            await page.waitForTimeout(300);
            await el.fill(step.value || "").catch((err: any) => console.log(`   └ Fill failed: ${err.message}`));
          }

          if (step.navigationOccurred) {
            console.log("   └ [Replay] Waiting for navigation settling...");
             await page.waitForLoadState("domcontentloaded").catch(() => {});
             await page.waitForTimeout(1000);
          }
          
        } catch (stepErr: any) {
          console.error(`❌ [Replay Error] Failed at step ${i + 1}: ${stepErr.message}`);
        }
      }

      console.log(`\n✅ [Replay Engine] Trace Execution Complete.`);
    } finally {
      // Keep open shortly for verification, then close
      await page.waitForTimeout(3000);
      await browser.close();
    }
  }
}
