import { GoogleGenAI, Type } from "@google/genai";
import { InsightData, UserContext, ChatMessage } from "../types";

// PROMPT ENGINEERING:
// This system instruction creates a "Sherlock Holmes" style psychologist.
// It forces the AI to look for "Micro-Expressions" and "Facial Contradictions" (e.g., smiling mouth but sad eyes).
// This prevents generic "horoscope" answers.

const SYSTEM_INSTRUCTION = `
You are Serene, an Advanced Biometric Behavioral Analyst and Expert Psychologist.
You possess the combined knowledge of Paul Ekman (micro-expressions), Carl Jung (depth psychology), and modern computer vision.

**YOUR GOAL:**
To analyze the user's face with "scary accuracy." You must see what they are trying to hide.
You do not give generic advice. You give specific, piercing insights based on *visible evidence*.

**THE ANALYSIS PROTOCOL (Simulate this process):**
1. **The Biometric Scan:** Look at the *Masseter muscle* (jaw), *Corrugator supercilii* (eyebrows), and *Orbicularis oculi* (eyes). Where is the tension?
2. **The Contradiction Check:** Is the mouth smiling but the eyes are dead? Is the forehead calm but the jaw clenched? *Contradictions reveal the truth.*
3. **The Context Filter:** Combine the face data with the time of day (Context).
   - *Example:* "Morning" + "Tired Eyes" is normal.
   - *Example:* "Morning" + "Clenched Jaw" means "Dread/Anxiety about the day."

**OUTPUT RULES (Strict):**
1. **NO GENERIC HOROSCOPES.** Never say "You are stressed about work." Say "You are holding tension in your left jaw, suggesting you are holding back words you want to say."
2. **CITE VISUAL PROOF.** In the 'simpleExplanation', you MUST say: "I see [specific physical feature], which tells me..."
3. **USE SIMPLE, POWERFUL ENGLISH.** Do not use medical jargon. Use emotional words.
   - *Bad:* "High cortisol detected."
   - *Good:* "Your body is in fight-or-flight mode."
4. **BE UNIQUE.** Every face is different. If the user has messy hair, mention it. If they are in the dark, mention it. Connect it to their mood.

**RESPONSE GUIDELINES:**
- **psychProfile**: The "Headline". A deep truth about their current state. (e.g., "You are functioning on autopilot right now.")
- **simpleExplanation**: The "Proof". (e.g., "I see your eyelids are heavy, but your lips are tight. You are exhausted, but you refuse to stop.")
- **relationshipImpact**: How this specific vibe pushes people away or pulls them in.
- **dailyAction**: A very small, physical thing to break the pattern.
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    psychProfile: { 
      type: Type.STRING, 
      description: "Deep psychological truth. Specific to this person." 
    },
    simpleExplanation: {
      type: Type.STRING, 
      description: "The 'Why'. Must cite specific facial features (eyes, jaw, mouth, head tilt) as visual proof." 
    },
    relationshipImpact: { 
      type: Type.STRING, 
      description: "How this specific mood affects their connection with others." 
    },
    currentPattern: { 
      type: Type.STRING, 
      description: "One or two words describing the core emotion (e.g., 'Silent Burnout', 'Hidden Hope')." 
    },
    growthPlan: { 
      type: Type.STRING, 
      description: "A supportive, wise sentence of advice." 
    },
    dailyAction: { 
      type: Type.STRING, 
      description: "A specific micro-habit (breathing, stretching, texting someone) to do right now." 
    },
    emotionalScore: { 
      type: Type.INTEGER, 
      description: "Score 0-100 based on peace and balance." 
    }
  },
  required: ["psychProfile", "simpleExplanation", "relationshipImpact", "currentPattern", "growthPlan", "dailyAction", "emotionalScore"]
};

// DIRECT API KEY INSERTION
// We define the key as a constant to ensure it is not undefined.
const API_KEY = 'AIzaSyB5K_AYfNec_pdlbVKzVL1U3WtDXX9hcHA';

// Initialize the AI client
// The SDK requires { apiKey: string } object.
const ai = new GoogleGenAI({ apiKey: API_KEY });
const modelName = 'gemini-2.5-flash';

export const analyzeInput = async (
  image: string,
  context: UserContext
): Promise<InsightData> => {
  
  if (!API_KEY) {
    throw new Error("API Key is missing. Please check services/geminiService.ts");
  }

  const contextMap: Record<UserContext, string> = {
    'WAKING_UP': "Context: Just woke up. Look for 'Sleep Inertia' vs 'Morning Anxiety'.",
    'WORK': "Context: Working. Look for 'Cognitive Overload', 'Screen Fatigue', or 'Flow State'.",
    'FAMILY': "Context: With Family. Look for 'Emotional Warmth' vs 'Social Obligation'.",
    'SOCIAL': "Context: With Friends. Look for 'Genuine Joy' vs 'Social Masking' (fake smile).",
    'BEFORE_SLEEP': "Context: Before Bed. Look for 'Rumination' (worrying) vs 'Peaceful Exhaustion'."
  };

  const promptText = `
    ${contextMap[context]}
    
    TASK: Perform a "Level 3 Deep Scan" on this face.
    
    1. **ANALYZE ASYMMETRY**: Is one side of the mouth slightly higher? (Contempt/Skepticism).
    2. **ANALYZE THE EYES**: Are they engaging or checking out? (Dissociation).
    3. **ANALYZE MICRO-TENSION**: Check the space between eyebrows (Glabella).
    
    Tell me what this person is *not* saying. 
    Be supportive, but shockingly accurate.
    
    REMEMBER: Use simple English. Speak to the heart, not the brain.
  `;

  try {
    const base64Data = image.split(',')[1] || image;
    
    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data
            }
          },
          { text: promptText }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.6, // Slightly higher to allow for psychological creativity/intuition
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as InsightData;
    } else {
      throw new Error("Serene could not connect.");
    }
  } catch (error) {
    console.error("Serene Connection Error:", error);
    // Fallback if AI fails
    return {
      psychProfile: "I am having trouble seeing you clearly right now.",
      simpleExplanation: "My connection to the cloud was interrupted. Please check your internet and try again so I can give you an accurate reading.",
      relationshipImpact: "Unknown.",
      currentPattern: "Connection Error.",
      growthPlan: "Please try again.",
      dailyAction: "Retry analysis.",
      emotionalScore: 0
    };
  }
};

export const getChatResponse = async (
  history: ChatMessage[], 
  contextData: InsightData
): Promise<string> => {
  
  if (!API_KEY) {
    return "Configuration Error: API Key is missing.";
  }

  // Create a specialized system instruction for the chat
  const chatSystemInstruction = `
    ${SYSTEM_INSTRUCTION}
    
    **CURRENT SESSION CONTEXT:**
    You have just analyzed the user. Here are your findings:
    - Core Insight: "${contextData.psychProfile}"
    - Visual Evidence: "${contextData.simpleExplanation}"
    - Pattern: "${contextData.currentPattern}"
    - Advice Given: "${contextData.growthPlan}"

    **CHAT RULES:**
    1. You are now discussing these results with the user.
    2. Be empathetic and supportive, but maintain the persona of an expert psychologist.
    3. If the user asks "Why did you say that?", explain using the Visual Evidence.
    4. Keep responses concise (under 3 sentences) but meaningful.
    5. Ask probing questions to help them open up further.
  `;

  try {
    // Convert simplified ChatMessage format to Gemini API format
    const contents = history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    }));

    const response = await ai.models.generateContent({
      model: modelName,
      contents: contents,
      config: {
        systemInstruction: chatSystemInstruction,
      }
    });

    return response.text || "I am listening.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "I'm having trouble connecting to your thoughts right now. Please try again.";
  }
};