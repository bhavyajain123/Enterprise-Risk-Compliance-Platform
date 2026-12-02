import { GoogleGenAI } from "@google/genai";
import env from "./environment.js";

const gemini = new GoogleGenAI({
  apiKey: env.geminiApiKey,
  httpOptions: {timeout: 90000}
});

export default gemini;