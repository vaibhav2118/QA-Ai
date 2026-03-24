import { ExplorerAgent } from "./ExplorerAgent";
import { BrokenLinkAgent } from "./BrokenLinkAgent";
import { ConsoleErrorAgent } from "./ConsoleErrorAgent";
import { NetworkHealthAgent } from "./NetworkHealthAgent";
import { BrokenMediaAgent } from "./BrokenMediaAgent";
import { FormValidationAgent } from "./FormValidationAgent";
import { PerformanceMetricAgent } from "./PerformanceMetricAgent";
import { HumanBehaviorAgent } from "./HumanBehaviorAgent";

export const agentRegistry = [
  new ExplorerAgent(),
  new BrokenLinkAgent(),
  new ConsoleErrorAgent(),
  new NetworkHealthAgent(),
  new BrokenMediaAgent(),
  new FormValidationAgent(),
  new PerformanceMetricAgent(),
  new HumanBehaviorAgent()
];
