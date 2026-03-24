import { Page } from "playwright";
import { logIssue } from "./state-manager";

export class OverlayHandler {
  static async handleOverlays(page: Page) {
    const overlayKeywords = ["accept", "close", "dismiss", "agree", "allow", "cookie", "newsletter"];
    
    try {
      // Look for high z-index elements or fixed/absolute overlays
      const overlayButton = await page.evaluate((keywords) => {
        const buttons = Array.from(document.querySelectorAll("button, [role='button'], a"));
        for (const btn of buttons) {
          const style = window.getComputedStyle(btn);
          const text = (btn as HTMLElement).innerText?.toLowerCase() || "";
          const isFixed = style.position === "fixed" || style.position === "absolute";
          const hasHighZ = parseInt(style.zIndex) > 10;
          
          if ((isFixed || hasHighZ) && keywords.some((k: string) => text.includes(k))) {
            return {
              text,
              selector: btn.className ? `.${btn.className.split(' ').join('.')}` : btn.tagName
            };
          }
        }
        return null;
      }, overlayKeywords);

      if (overlayButton) {
        console.log(`  [Chaos] Detected potential overlay/banner: "${overlayButton.text}". Attempting to close...`);
        // Simple click attempt
        await page.click(`text="${overlayButton.text}"`, { timeout: 2000 }).catch(() => {});
      }
    } catch (err) {
      // Silent fail for overlay handling
    }
  }
}

export class SafetyFilter {
  static isDestructive(text: string): boolean {
    const destructiveKeywords = [
      "delete", "remove", "pay", "checkout", "confirm payment", 
      "unsubscribe", "cancel subscription", "terminate", "wipe"
    ];
    const normalized = text.toLowerCase();
    return destructiveKeywords.some(k => normalized.includes(k));
  }
}

export class LoopGuard {
  private history: string[] = [];
  private maxRepeats = 3;

  track(url: string, domHash: string): boolean {
    const fingerprint = `${url}|${domHash}`;
    this.history.push(fingerprint);
    
    if (this.history.length > 20) this.history.shift();

    const repeats = this.history.filter(f => f === fingerprint).length;
    return repeats >= this.maxRepeats;
  }

  static async getDOMHash(page: Page): Promise<string> {
    return await page.evaluate(() => {
      // Create a simplified structural hash
      const nodes = Array.from(document.querySelectorAll("body *"));
      return nodes.length.toString() + (document.body.innerText.length % 1000).toString();
    });
  }
}

export class AuthGuard {
  static async isBlockedByAuth(page: Page): Promise<boolean> {
    const loginKeywords = ["login", "signin", "sign-in", "log-in", "password", "authenticate"];
    const url = page.url().toLowerCase();
    
    // Check URL
    if (loginKeywords.some(k => url.includes(k))) return true;
    
    // Check DOM for login forms
    return await page.evaluate((keywords) => {
      const inputs = Array.from(document.querySelectorAll("input[type='password']"));
      if (inputs.length > 0) return true;
      
      const buttons = Array.from(document.querySelectorAll("button, a"));
      const loginButtons = buttons.filter(btn => 
        keywords.some((k: string) => (btn as HTMLElement).innerText?.toLowerCase().includes(k))
      );
      return loginButtons.length > 2; // High signal for a login page
    }, loginKeywords);
  }
}
