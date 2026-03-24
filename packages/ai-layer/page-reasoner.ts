import { openai } from "./llm-client";

export interface PageAIReasoning {
  page_type: string;
  risk_level: number;
  recommended_agents: string[];
  confidence: number;
  strategy_to_use?: "aggressive" | "balanced" | "surface";
  ux_audit?: {
    friction_points: string[];
    readability_score: number;
    accessibility_notes: string;
    suggestion: string;
  };
}

export async function reasonAboutPage(pageData: any): Promise<PageAIReasoning | null> {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  const prompt = `
You are a senior UX/QA Analyst. Analyze the following page:
Title: ${pageData.title}
Structural Features: ${JSON.stringify(pageData)}

Perform a deep vertical audit focusing on UX, UI Consistency, and Technical Risk.
Respond ONLY with valid JSON in this format:
{
  "page_type": "string",
  "risk_level": number (1-100),
  "recommended_agents": ["string"],
  "confidence": number (0-1),
  "strategy_to_use": "aggressive" | "balanced" | "surface",
  "ux_audit": {
    "friction_points": ["string"],
    "readability_score": number (1-100),
    "accessibility_notes": "string",
    "suggestion": "string"
  }
}
`;

  let retries = 3;
  let delay = 1000;

  while (retries > 0) {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const content = response.choices[0].message.content;
      if (!content) throw new Error("Empty AI response");

      return JSON.parse(content) as PageAIReasoning;
    } catch (error: any) {
      console.warn(`AI reasoning retry (${4 - retries}/3)...`);
      retries--;
      if (retries === 0) break;
      await new Promise(res => setTimeout(res, delay));
      delay *= 2;
    }
  }

  return null;
}
