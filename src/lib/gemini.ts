import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Use gemini-3.5-flash-lite as the active fast model in Google AI Studio
export const geminiModel = genAI.getGenerativeModel({
  model: 'gemini-3.5-flash-lite',
});

export default genAI;
