
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, VoiceOrigin, ThreatLevel } from "../types";

const getAIClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    origin: {
      type: Type.STRING,
      description: "Classification: HUMAN or AI_GENERATED. Be extremely critical.",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Confidence percentage (0-100). Only 100% if signal is indisputable.",
    },
    threatLevel: {
      type: Type.STRING,
      description: "LOW, MEDIUM, HIGH, or CRITICAL.",
    },
    explanation: {
      type: Type.STRING,
      description: "Deep forensic report summarizing the final verdict.",
    },
    forensicIndicators: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of 3-5 specific technical signal artifacts or biological cues detected.",
    },
    dnaProfile: {
      type: Type.OBJECT,
      properties: {
        pitchVariance: { type: Type.NUMBER },
        breathingPattern: { type: Type.NUMBER },
        rhythmRegularity: { type: Type.NUMBER },
        emotionalDepth: { type: Type.NUMBER },
        noiseProfile: { type: Type.NUMBER },
      },
      required: ["pitchVariance", "breathingPattern", "rhythmRegularity", "emotionalDepth", "noiseProfile"]
    }
  },
  required: ["origin", "confidence", "threatLevel", "explanation", "forensicIndicators", "dnaProfile"]
};

export async function analyzeVoice(audioBase64: string, mimeType: string): Promise<AnalysisResult> {
  const ai = getAIClient();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', 
      contents: {
        parts: [
          {
            inlineData: {
              data: audioBase64,
              mimeType: mimeType,
            },
          },
          {
            text: `SYSTEM MISSION: WORLD-CLASS FORENSIC AUDIO AUDIT. 
            Your goal is 100% detection accuracy. You are identifying "Silicon Fingerprints".
            
            PERFORM DEEP SIGNAL ANALYSIS ON:
            1. PHASE CORRELATION: Check for synthetic phase shifts in vowel transitions.
            2. SPECTRAL NOISE FLOOR: Identify "Digital Silence" artifacts or artificial dither.
            3. BIOMETRIC CONSISTENCY: Audit the micro-timing of plosives (p, b, t) and the organic flow of sibilants (s, z).
            4. NEURAL ARTIFACTS: Look for RVC/TTS-specific metallic "shimmer" in high-frequency bands.
            5. PROSODIC MATHEMATICS: Differentiate between human rhythmic entropy and AI cadence patterns.
            
            Return a definitive classification. If any synthetic marker is found, it is AI_GENERATED.
            Strictly follow the JSON schema provided.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        // MAXING OUT THINKING BUDGET (32k) for absolute forensic precision
        thinkingConfig: { thinkingBudget: 32768 }
      },
    });

    const result = JSON.parse(response.text || "{}");
    
    return {
      ...result,
      timestamp: Date.now()
    };
  } catch (error) {
    console.error("Forensic analysis error:", error);
    throw new Error("Deep Forensic Scan failed. Ensure audio signal is clear for DNA extraction.");
  }
}
