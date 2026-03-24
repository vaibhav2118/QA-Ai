import { BaseAgent, AgentContext } from "./BaseAgent";
import { logIssue } from "../core-engine/state-manager";

export class FormValidationAgent extends BaseAgent {
  constructor() {
    super("FormValidationAgent");
  }

  shouldActivate(context: AgentContext): boolean {
    return context.visitedUrls.size > 0;
  }

  async execute(context: any): Promise<void> {
    const { page, state } = context;

    const forms = await page.$$("form");
    if (forms.length > 0) state.metrics.totalFormsFound++; // Count each page with forms once
    if (forms.length === 0) return;

    console.log(`🛠 [FormValidationAgent] Testing ${forms.length} forms with fuzzing...`);

    for (const formHandle of forms) {
      const inputs = await formHandle.$$("input:not([type='submit']), textarea, select");
      const submit = await formHandle.$('button, input[type="submit"], input[type="button"], [role="button"], a.btn, a.button, form a');

      if (!submit) continue;

      const strategies = [
        { name: "Empty", values: {} },
        { name: "Valid", values: { email: "test@domain.com", name: "QA Auditor", tel: "1234567890", message: "Stability and Depth Audit" } },
        { name: "Invalid", values: { email: "invalid-email", tel: "abc" } },
        { name: "Boundary", values: { name: "a".repeat(256), message: "x" } }
      ];

      for (const strat of strategies) {
        console.log(`  [Fuzz] Executing Strategy: ${strat.name}`);
        
        try {
          // Fill based on strategy
          for (const input of inputs) {
            const type = await input.getAttribute("type") || await input.evaluate((el: HTMLElement) => el.tagName.toLowerCase());
            const nameAttr = await input.getAttribute("name") || await input.getAttribute("id") || "";
            
            let val = "";
            if (strat.name !== "Empty") {
              if (nameAttr.includes("email") || type === "email") val = strat.values.email || "test@test.com";
              else if (nameAttr.includes("name")) val = strat.values.name || "Test User";
              else if (nameAttr.includes("message") || type === "textarea") val = strat.values.message || "Test Message";
              else if (nameAttr.includes("phone") || nameAttr.includes("tel") || type === "tel") val = strat.values.tel || "9999999999";
              else val = "Audit Value";
            }
            await input.fill(val).catch(() => {});
          }

          const currentUrl = page.url();
          await submit.click();
          await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {});

          // Detect Results
          const result = await page.evaluate(() => {
            const hasErrors = document.querySelector(".error, .invalid-feedback, .wpcf7-not-valid-tip, :invalid") !== null;
            const hasSuccess = document.querySelector(".success, .message-sent, .thank-you, [id*='success']") !== null;
            return { hasErrors, hasSuccess };
          });
          
          const navigationOccurred = page.url() !== currentUrl;
          const isSignificant = result.hasErrors || result.hasSuccess || navigationOccurred;

          if (isSignificant) {
            // Stage 16: Capture Evidence
            const stepId = state.interactionTimeline.length + 1;
            const screenshotPath = `screenshots/step-${stepId}.png`;
            const domSnapshotPath = `snapshots/step-${stepId}.html`;
            
            await page.screenshot({ path: screenshotPath, fullPage: false }).catch(() => {});
            const domHtml = await page.content().catch(() => "");
            const fs = require('fs');
            try { fs.writeFileSync(domSnapshotPath, domHtml); } catch(e){}

            state.interactionTimeline.push({
              timestamp: Date.now(),
              url: currentUrl,
              actionType: "submit",
              selector: `form:has-text("${submit.innerText || "Submit"}") button`, // Fallback for deterministic replay
              value: strat.name,
              navigationOccurred,
              screenshotPath,
              domSnapshotPath
            });
          }

          if (result.hasErrors) {
            console.log(`  [Result] Validation error caught (Strategy: ${strat.name})`);
          } else if (result.hasSuccess || navigationOccurred) {
            console.log(`  [Result] Submission successful or redirected (Strategy: ${strat.name})`);
            state.metrics.formsTested++;
            break; // Form submitted, move to next form
          }

        } catch (err: any) {
          console.warn(`  [Form Error] Step failed: ${err.message}`);
        }
      }
    }
  }
}
