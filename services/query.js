// services/query.js
import { getEmbedding } from "../lib/embedding.js";
import { searchFaiss } from "../lib/faissStore.js";
import fetch from "node-fetch";

export async function queryRAG(userQuery) {
  const queryVector = await getEmbedding(userQuery);
  const searchRes = await searchFaiss(queryVector, 5);

  const context = searchRes.map((r) => r.payload.content).join("\n---\n");

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=" +
      process.env.GEMINI_API_KEY,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Answer the query using the context:\n\n${context}\n\nQuery: ${userQuery}`,
              },
            ],
          },
        ],
      }),
    }
  );

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
}
