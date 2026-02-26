import { GoogleGenAI } from "@google/genai";

const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  return new GoogleGenAI({ apiKey });
};

export const analyzeSyllabusImage = async (base64Data: string, mimeType: string) => {
  const ai = getAI();
  const model = "gemini-3-flash-preview"; // Using flash for speed and better compatibility with free keys

  const prompt = `
    Analyze this syllabus. 
    1. Extract all major topics and sub-topics.
    2. Identify the main subject/course name.
    3. For each major topic, provide:
       - A clear title.
       - A short description of what it covers.
       - 3-4 specific search queries to find the best educational resources (YouTube, Documentation, Articles).
    
    Return the data in a structured JSON format:
    {
      "subject": "Subject Name",
      "topics": [
        {
          "title": "Topic Title",
          "description": "Brief description",
          "searchQueries": ["query 1", "query 2"]
        }
      ]
    }
  `;

  const result = await ai.models.generateContent({
    model: model,
    contents: [
      {
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: prompt }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(result.text || "{}");
};

export const getResourcesForTopic = async (topic: string, queries: string[]) => {
  const ai = getAI();
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Find the best educational resources for the topic: "${topic}".
    Use these specific queries if helpful: ${queries.join(", ")}.
    
    I need:
    1. 4-5 high-quality YouTube video links (educational channels like Khan Academy, FreeCodeCamp, CrashCourse, etc.)
    2. 4-5 authoritative documentation or article links (MDN, W3Schools, GeeksforGeeks, official docs, StackOverflow, or academic sites).
    
    Return the result as JSON:
    {
      "videos": [{ "title": "Video Title", "url": "URL", "channel": "Channel Name" }],
      "articles": [{ "title": "Article Title", "url": "URL", "source": "Source Name" }]
    }
  `;

  const result = await ai.models.generateContent({
    model: model,
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(result.text || "{}");
};
