import { GoogleGenAI, ChatSession } from "@google/genai";
import { AGENTS } from "../constants";

// Initialize directly with the environment variable as per strict guidelines
const aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
let chatSession: ChatSession | null = null;

export const getChatSession = async (): Promise<ChatSession> => {
  if (!chatSession) {
    const model = 'gemini-3-flash-preview';
    
    chatSession = aiClient.chats.create({
      model: model,
      config: {
        systemInstruction: AGENTS.baldwin.systemPrompt,
        temperature: 0.7,
      }
    });
  }
  return chatSession;
};

export const sendMessage = async (text: string): Promise<string> => {
  const session = await getChatSession();
  const response = await session.sendMessage({ message: text });
  return response.text || "No response received.";
};