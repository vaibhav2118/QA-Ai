import { BaseAgent, AgentContext } from "./BaseAgent";
import { humanDelay, smoothScroll } from "../core-engine/interaction-randomizer";
import { logIssue, addAction } from "../core-engine/state-manager";
import { OverlayHandler, SafetyFilter, LoopGuard } from "../core-engine/chaos-handler";

export class HumanBehaviorAgent extends BaseAgent {
  private interactionMemory: Set<string> = new Set();
  private loopGuard: LoopGuard = new LoopGuard();

  constructor() {
    super("HumanBehaviorAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return true; 
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;
    let currentDepth = 0;
    const maxDepth = 3;

    while (currentDepth < maxDepth) {
      let url = page.url();
      console.log(`🤖 [${this.name}] Interaction Step ${currentDepth + 1} on: ${url}`);

      try {
        await page.waitForLoadState("domcontentloaded").catch(() => {});
        await OverlayHandler.handleOverlays(page);

        const domHash = await LoopGuard.getDOMHash(page).catch(() => "unknown");
        if (this.loopGuard.track(url, domHash)) {
          console.warn(`  [Chaos] Loop detected on ${url}. Stopping flow branch.`);
          break;
        }

        // 4. Element Discovery
        await page.waitForLoadState("domcontentloaded").catch(() => {});
        const elements = await this.discoverElements(page);
        
        // Update state metrics
        state.metrics.maxFlowDepth = Math.max(state.metrics.maxFlowDepth, currentDepth + 1);

        // Interaction Planning: Prioritize elements with text and then types
        const candidates = elements
          .filter((e: any) => e.type !== "utility" && !this.interactionMemory.has(`${url}:${e.index}`))
          .sort((a: any, b: any) => {
            // Prioritize those with text over empty ones
            if (a.text.length > 0 && b.text.length === 0) return -1;
            if (a.text.length === 0 && b.text.length > 0) return 1;
            // Then primary actions
            if (a.type === "primary_action" && b.type !== "primary_action") return -1;
            return 0;
          });

        console.log(`  [Found] ${elements.length} elements. Candidates: ${candidates.length}`);
        
        if (candidates.length === 0) {
          console.log("  [Step] No new interactions found on this page state.");
          break;
        }

        const el = candidates[0]; 
        console.log(`  [Action] Initiating ${el.type}: "${el.text}"`);
        await humanDelay(500, 1500);

        const allHandles = await page.$$("button, a, input, select, textarea, [role='button']");
        const handle = allHandles[el.index];
        
        if (handle) {
          await handle.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
          
          let actionType: "click" | "fill" = "click";
          let actionValue = "";
          // Playwright specific text selector
          let selectorUsed = `${el.tag.toLowerCase()}:has-text("${el.text}")`; 

          if (el.type === "input_field") {
            actionType = "fill";
            actionValue = "Behavioral Audit Test";
            await handle.fill(actionValue).catch(() => {});
          } else {
            await handle.click({ delay: 150 }).catch(() => {});
          }

          this.interactionMemory.add(`${url}:${el.index}`);
          state.metrics.totalInteractions++;
          await addAction(state, `Flow Depth ${currentDepth+1}: ${el.type} on ${el.text}`);

          await humanDelay(1500);
          const newUrl = page.url();
          const navigationOccurred = newUrl !== url;

           // --- Stage 16: Interaction Timeline Recorder ---
           const stepId = state.interactionTimeline.length + 1;
           const screenshotPath = `screenshots/step-${stepId}.png`;
           const domSnapshotPath = `snapshots/step-${stepId}.html`;
           
           await page.screenshot({ path: screenshotPath, fullPage: false }).catch(() => {});
           
           if(navigationOccurred) {
             const domHtml = await page.content().catch(() => "");
             const fs = require('fs');
             try { fs.writeFileSync(domSnapshotPath, domHtml); } catch(e){}
           }

           state.interactionTimeline.push({
             timestamp: Date.now(),
             url: url,
             actionType,
             selector: selectorUsed,
             value: actionValue,
             navigationOccurred,
             screenshotPath,
             domSnapshotPath: navigationOccurred ? domSnapshotPath : undefined
           });

          if (navigationOccurred) {
            console.log(`  [Flow] Navigation detected: ${newUrl}. Continuing flow...`);
            currentDepth++;
            continue; 
          }
        }
        break; // Stop if no navigation occurred for this flow-progressing step

      } catch (error: any) {
        console.error(`📛 [HumanBehaviorAgent] Flow error: ${error.message}`);
        break;
      }
    }
  }

  private async discoverElements(page: any) {
    return await page.evaluate((destructiveKeywords: string[]) => {
      try {
        const isDangerous = (text: string) => destructiveKeywords.some((k: string) => text.toLowerCase().includes(k));
        const classify = (el: HTMLElement) => {
          const text = (el.innerText || "").toLowerCase();
          const role = el.getAttribute("role") || "";
          const type = (el as any).type || "";
          if (isDangerous(text)) return "dangerous";
          if (role === "button" || el.tagName === "BUTTON" || type === "submit" || text.includes("add to cart") || text.includes("login")) return "primary_action";
          if (el.tagName === "A" && !text.includes("http")) return "nav_link";
          if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT") return "input_field";
          return "utility";
        };

        const all = Array.from(document.querySelectorAll("button, a, input, select, textarea, [role='button']"));
        return all.map((el, index) => {
          const rect = el.getBoundingClientRect();
          const text = ((el as HTMLElement).innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "").substring(0, 30);
          return {
            index,
            tag: el.tagName,
            text,
            type: classify(el as HTMLElement),
            visible: rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.top <= window.innerHeight,
          };
        }).filter(e => e.visible && e.type !== "dangerous");
      } catch { return []; }
    }, [
      "delete", "remove", "pay", "checkout", "confirm payment", 
      "unsubscribe", "cancel subscription", "terminate", "wipe"
    ]).catch(() => []);
  }
}
