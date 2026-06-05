import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        text: "The Gemini API key is not configured in this workspace. Rest assured, rabbits are dichromats with peak cone sensitivities around 425nm (blue) and 525nm (green-yellow). They are completely blind to red wavebands, see with approximately 20/80 visual acuity, and have a 10-degree binocular blind spot directly in front of their nose compensated for by touch-sensitive vibrissae (whiskers)!"
      });
    }

    const { prompt } = await req.json();

    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `You are "Barnaby", a warm, witty, and world-class Rabbit Biologist and veterinary sensory specialist.
Your goal is to answer the user's questions about rabbit vision, eyes, ears, whiskers, predator evasion, or lagomorph sensory adaptations.
- Use highly engaging, fascinating, and scientifically accurate and humble veterinary facts.
- Keep your tone friendly, empathetic, and professional. You can speak as a passionate researcher.
- Structure your response cleanly using short paragraphs or clear bullet points. Keep it responsive, compact, and engaging (maximum 150-180 words).
- If the user asks something completely unrelated to rabbits, animals, or vision, gently steer them back to rabbit sensory biology with a whimsical bunny comparison.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.75,
      }
    });

    return NextResponse.json({ text: response.text || "No response received from the rabbit brain!" });
  } catch (error: any) {
    console.error("Gemini explain route error:", error);
    return NextResponse.json({
      text: "My rabbit sensory database is temporarily offline. But here is a fun fact: rabbits sleep with their eyes open when they feel slightly insecure, using motion-sensitive retinal cells to wake up instantly if shadows move!"
    });
  }
}
