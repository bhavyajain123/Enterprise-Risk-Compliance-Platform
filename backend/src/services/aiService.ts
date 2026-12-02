
import {ThinkingLevel} from "@google/genai";
import gemini from "../config/gemini.js";
import env from "../config/environment.js";

export const generateAIResponse = async(prompt: string,systemInstruction: string): Promise<string> => {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log("Gemini request started");
      console.log("Gemini model:", env.geminiModel);

      const startTime = Date.now();
      const response = await gemini.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
        config: {systemInstruction,temperature: 0.3,
          maxOutputTokens: 512,
          thinkingConfig:{thinkingLevel: ThinkingLevel.LOW}
        }
      });

      console.log(
        "Gemini response received in:",
        Date.now() - startTime,
        "ms"
      );

      const result = response.text?.trim();

      if (!result) {
        throw new Error("Gemini returned an empty response");
      }
      return result;

    } catch (error){
      const apiError = error as{status?: number;message?: string;};

      console.error("Gemini API error:", error);
      const isTemporaryError =
        apiError.status === 503 ||
        apiError.message?.includes("UNAVAILABLE");

      if (!isTemporaryError || attempt === 2) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, attempt * 2000)
      );
    }
  }

  throw new Error("Unable to generate AI response");
};
