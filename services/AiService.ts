
import { GoogleGenAI, SchemaType } from "@google/genai";
import { Slice } from '../types';

export class AiService {
  
  private getClient(): GoogleGenAI {
    const key = localStorage.getItem('soundflip_ai_key') || process.env.API_KEY || '';
    if (!key) throw new Error("API Key missing. Please go to Profile and add your Gemini API Key.");
    return new GoogleGenAI({ apiKey: key });
  }

  /**
   * Sends audio to Gemini to identify start/end times of drum hits and generate a sequence.
   */
  async analyzeAndSequence(base64Audio: string, durationMs: number): Promise<{ slices: Slice[], sequence: boolean[][] }> {
    // Remove data URL header if present
    const cleanBase64 = base64Audio.split(',')[1] || base64Audio;

    // Use Gemini 2.0 Flash Exp for robust multimodal support
    const model = 'gemini-2.0-flash-exp';
    
    const prompt = `
      You are a music production AI. Analyze the provided audio drum loop.
      
      Task 1: Identify the individual drum hits (transients). Return a list of 'slices' where each slice has a 'startMs', 'endMs', and a 'label' (e.g., Kick, Snare, HiHat, Perc, Vocal).
      
      Task 2: Based on the identified slices, create a 16-step sequencer pattern (4/4 time signature) that would sound good using these sounds.
      
      Return a SINGLE JSON object with this structure:
      {
        "slices": [
          {"startMs": 0, "endMs": 200, "label": "Kick"},
          ...
        ],
        "sequence": [
          [false, true, ...], // Step 1: Array of booleans representing which pad (slice) is active. Length must be equal to number of slices (up to 16).
          ... // Total 16 steps
        ]
      }
      
      Constraints:
      - Max 16 slices.
      - 'sequence' must be an array of 16 arrays.
      - Each inner sequence array length should match the slice count (max 16).
      - Ensure 'startMs' and 'endMs' are within 0 and ${durationMs}.
      - Respond ONLY with raw JSON.
    `;

    try {
      const ai = this.getClient();
      const response = await ai.models.generateContent({
        model: model,
        contents: {
          parts: [
            { inlineData: { mimeType: 'audio/wav', data: cleanBase64 } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text;
      if (!text) throw new Error("No response from AI");

      const result = JSON.parse(text);
      
      // Post-process slices to ensure IDs and types
      const slices: Slice[] = result.slices.map((s: any, i: number) => ({
        id: `ai-slice-${Date.now()}-${i}`,
        startMs: Number(s.startMs),
        endMs: Number(s.endMs),
        label: s.label || `Slice ${i+1}`,
        fadeInMs: 0,
        fadeOutMs: 0,
        gain: 1.0
      }));

      // Post-process sequence to ensure 16x16 format (Sequence in app is [step][pad])
      const rawSeq = result.sequence;
      const sequence: boolean[][] = Array.from({ length: 16 }, (_, stepIdx) => {
        const stepRow = rawSeq[stepIdx] || [];
        // Map step row to 16 pads
        return Array.from({ length: 16 }, (_, padIdx) => {
          return !!stepRow[padIdx]; 
        });
      });

      return { slices, sequence };

    } catch (e: any) {
      console.error("AI Analysis Failed", e);
      throw new Error(`AI Error: ${e.message || 'Unknown error'}`);
    }
  }
}

export const aiService = new AiService();
