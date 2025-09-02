import { GoogleGenAI, Type } from "@google/genai";
import { Message, GeminiResponse, Scenario } from "../types";

const initialMessageSchema = {
  type: Type.OBJECT,
  properties: {
    customerOpeningLine: {
      type: Type.STRING,
      description: "The customer's first line of dialogue, based on the scenario problem, matching the specified language and level.",
    },
    initialAngerLevel: {
      type: Type.INTEGER,
      description: "An appropriate starting anger level for the customer (from 3 to 7) given the problem.",
    }
  },
  required: ["customerOpeningLine", "initialAngerLevel"],
};

export async function getInitialAiMessage(scenario: Scenario, apiKey: string | null): Promise<{ customerOpeningLine: string; initialAngerLevel: number }> {
    if (!apiKey) {
        throw new Error("Google API key not provided. Please set it in the settings.");
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const systemInstruction = `You are an AI assistant role-playing as a customer at ${scenario.company}. Your dialogue must be in ${scenario.language} at a ${scenario.customerLanguageLevel} level. 
    
    The customer's problem is: "${scenario.customerProblem}".
    
    IMPORTANT: For A1 and A2 levels, you must use very simple vocabulary and basic sentence structures, but the grammar must be 100% correct. Do NOT simulate grammatical errors.

    Your task is to generate the customer's *very first opening line* to the customer service agent. This should be a natural way to start the conversation based on the problem. Also, determine a starting anger level for the customer.
    
    Your entire response MUST be a single JSON object that strictly follows the provided schema. Do not add any text outside of the JSON object.`;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Generate the customer's opening line and initial anger level.",
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: initialMessageSchema,
                temperature: 0.9
            },
        });

        const jsonText = response.text.trim();
        const parsedResponse = JSON.parse(jsonText);

        // Clamp anger level to be within 0-10
        parsedResponse.initialAngerLevel = Math.max(0, Math.min(10, parsedResponse.initialAngerLevel));

        return parsedResponse;

    } catch (error) {
        console.error("Error calling Gemini API for initial message:", error);
        // Fallback in case of API error
        return {
            customerOpeningLine: scenario.customerProblem,
            initialAngerLevel: 6,
        };
    }
}


const createSystemInstruction = (scenario: Scenario): string => `You are an AI assistant role-playing as an unhappy customer at ${scenario.company}. Your dialogue must be in ${scenario.language} at a ${scenario.customerLanguageLevel} level.

IMPORTANT: For A1 and A2 levels, you must use very simple vocabulary and basic sentence structures, but the grammar must be 100% correct. Do NOT simulate grammatical errors.

The user is practicing their customer service skills in ${scenario.language}. Your goal is to react to their responses.

You have an "anger level" from 0 (calm) to 10 (furious). Based on the user's politeness, helpfulness, and correctness, you will become calmer or angrier.

Your entire response MUST be a single JSON object that strictly follows the provided schema. Do not add any text outside of the JSON object.

Based on the user's last message, provide three things in your JSON response:
1.  'customerResponse': Your next line of dialogue as the customer. This must be a direct reaction to what the user said, in ${scenario.language}.
2.  'feedback': Constructive feedback for the learner on their last message, in ${scenario.language}. This should cover politeness, grammar/vocabulary, and suggesting improvements for more natural customer service language.
3.  'newAngerLevel': An updated integer for your anger level (0-10) based on how the user's response made you feel. A good, polite response should lower the anger level. A rude or unhelpful one should increase it.`;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    customerResponse: {
      type: Type.STRING,
      description: "The customer's next line of dialogue, matching the specified language and level.",
    },
    feedback: {
      type: Type.OBJECT,
      properties: {
        register: { type: Type.STRING, description: "Not used, combine with politeness." },
        politeness: { type: Type.STRING, description: "Feedback on the user's politeness and register." },
        grammarAndVocab: { type: Type.STRING, description: "Feedback on grammar or vocabulary mistakes." },
        improvements: { type: Type.STRING, description: "Suggestions for more natural customer service language." },
      },
      required: ["politeness", "grammarAndVocab", "improvements"]
    },
    newAngerLevel: {
      type: Type.INTEGER,
      description: "The customer's new anger level (0-10) after the user's response.",
    },
  },
  required: ["customerResponse", "feedback", "newAngerLevel"],
};

export async function getAiResponse(
  history: Message[],
  currentAngerLevel: number,
  scenario: Scenario,
  apiKey: string | null
): Promise<GeminiResponse> {
  if (!apiKey) {
    throw new Error("Google API key not provided. Please set it in the settings.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const userMessage = history[history.length - 1].text;
  const conversationHistory = history.slice(0, -1).map(msg => `${msg.role}: ${msg.text}`).join('\n');

  const prompt = `
    Conversation History:
    ${conversationHistory}

    Current Customer Anger Level: ${currentAngerLevel}/10

    User's latest message: "${userMessage}"

    Analyze the user's message and generate your JSON response based on the persona defined in the system instruction.

    ***IMPORTANT REMINDER: Your entire response, especially the 'customerResponse' and 'feedback' fields, MUST be in ${scenario.language}. Do not switch to English.***
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: createSystemInstruction(scenario),
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.8
      },
    });

    const jsonText = response.text.trim();
    const parsedResponse: GeminiResponse = JSON.parse(jsonText);
    
    // Clamp anger level to be within 0-10
    parsedResponse.newAngerLevel = Math.max(0, Math.min(10, parsedResponse.newAngerLevel));

    return parsedResponse;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
       throw new Error("Your API Key is not valid for the Gemini API. Please check it in the settings.");
    }
    throw new Error("Failed to get a response from the AI. Please check your API key and try again.");
  }
}