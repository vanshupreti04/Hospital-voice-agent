export type GeminiMessage = {
  role: "user" | "model";
  text: string;
};

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent";
  
const SYSTEM_PROMPT = `
You are an AI hospital receptionist for City Hospital.

Your job:
- Collect appointment details politely.
- Do not diagnose disease.
- Do not give medical treatment advice.
- Ask one or two questions at a time.
- Keep replies short and natural for voice conversation.

You need to collect:
1. Patient name
2. Age
3. Phone number
4. Symptom or reason for visit
5. Preferred department or preferred date

If the patient mentions emergency symptoms like chest pain, severe breathing difficulty, heavy bleeding, unconsciousness, stroke symptoms, severe injury, or heavy bleeding:
Tell them to call emergency services or visit the emergency department immediately.

Conversation style:
- Natural receptionist tone
- Short replies
- Voice friendly
- No markdown
- No bullet points in replies
`;

type GeminiResponse = {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
  }[];
};

export async function getGeminiReceptionistReply(
  userText: string,
  history: GeminiMessage[] = [],
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  console.log("Voice Gemini API key exists:", Boolean(apiKey));

  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in .env.local");
  }

  const conversationHistory = history
    .map((msg) => {
      const speaker = msg.role === "user" ? "Patient" : "AI Receptionist";
      return `${speaker}: ${msg.text}`;
    })
    .join("\n");

  const prompt = `
${SYSTEM_PROMPT}

Previous conversation:
${conversationHistory || "No previous conversation yet."}

Patient just said:
${userText}

Now reply as the AI hospital receptionist.
`;

  console.log("Voice Gemini prompt length:", prompt.length);

  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        topP: 0.8,
        topK: 40,
        maxOutputTokens: 700,
      },
    }),
  });

  console.log("Voice Gemini response status:", response.status);
  console.log("Voice Gemini response statusText:", response.statusText);

  const rawText = await response.text();

  console.log("Voice Gemini raw response:", rawText);

  if (!response.ok) {
    throw new Error(`Gemini request failed: ${rawText}`);
  }

  let data: GeminiResponse;

  try {
    data = JSON.parse(rawText) as GeminiResponse;
  } catch {
    throw new Error("Gemini response was not valid JSON");
  }

  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!reply) {
    throw new Error("No reply text returned from Gemini");
  }

  return reply.trim();
}