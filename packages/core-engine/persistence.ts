import fs from "fs";
import path from "path";
import { QAState } from "./state-manager";

const STATE_FILE = path.join(process.cwd(), "state.json");
const BACKUP_FILE = path.join(process.cwd(), "state.json.bak");

export function saveState(state: QAState) {
  try {
    const data = JSON.stringify({
      ...state,
      visitedUrls: Array.from(state.visitedUrls),
      urlVisitCount: Array.from(state.urlVisitCount.entries()),
    }, null, 2);
    
    // Write to a temporary file first to avoid corruption mid-write
    const tempFile = `${STATE_FILE}.tmp`;
    fs.writeFileSync(tempFile, data);
    
    if (fs.existsSync(STATE_FILE)) {
      fs.copyFileSync(STATE_FILE, BACKUP_FILE); // Create a backup
    }
    
    fs.renameSync(tempFile, STATE_FILE);
  } catch (error) {
    console.error("📛 Failed to save state:", error);
  }
}

export function loadState(): Partial<QAState> | null {
  if (!fs.existsSync(STATE_FILE)) return null;
  
  try {
    const data = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
    
    // Basic structural validation
    if (!Array.isArray(data.visitedUrls)) throw new Error("Invalid state: visitedUrls is not an array");

    return {
      ...data,
      visitedUrls: new Set(data.visitedUrls),
      urlVisitCount: new Map(data.urlVisitCount),
    };
  } catch (error) {
    console.error("📛 State corruption detected. Attempting backup recovery...");
    if (fs.existsSync(BACKUP_FILE)) {
      try {
        const backupData = JSON.parse(fs.readFileSync(BACKUP_FILE, "utf-8"));
        return {
          ...backupData,
          visitedUrls: new Set(backupData.visitedUrls),
          urlVisitCount: new Map(backupData.urlVisitCount),
        };
      } catch {
        console.error("📛 Backup also corrupted.");
      }
    }
    return null;
  }
}
