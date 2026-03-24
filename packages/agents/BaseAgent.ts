export interface AgentContext {
  page: any;
  visitedUrls: Set<string>;
  baseUrl: string;
}

export abstract class BaseAgent {
  name: string;

  constructor(name: string) {
    this.name = name;
  }

  getName(): string {
    return this.name;
  }

  abstract shouldActivate(context: AgentContext): boolean;

  abstract execute(context: AgentContext): Promise<void>;
}
