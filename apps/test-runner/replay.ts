import { ReplayRunner } from "../../packages/core-engine/ReplayRunner";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const args = process.argv.slice(2);
  const traceFile = args[0];

  if (!traceFile) {
    console.error("❌ Error: Please provide a path to a bug-trace JSON file.");
    console.error("   Usage: npx ts-node apps/test-runner/replay.ts <path-to-trace.json>");
    process.exit(1);
  }

  const fullPath = path.resolve(traceFile);
  if (!fs.existsSync(fullPath)) {
    console.error(`❌ Error: Trace file not found at ${fullPath}`);
    process.exit(1);
  }

  try {
    const traceData = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    
    // Convert trace back to mock state for ReplayRunner
    const mockState: any = {
      interactionTimeline: traceData.timeline || []
    };

    if (mockState.interactionTimeline.length === 0) {
      console.error("❌ Error: Trace file is empty or missing 'timeline' array.");
      process.exit(1);
    }

    await ReplayRunner.runTrace(mockState);
  } catch (err: any) {
    console.error(`❌ Error parsing or running trace: ${err.message}`);
    process.exit(1);
  }
}

main();
