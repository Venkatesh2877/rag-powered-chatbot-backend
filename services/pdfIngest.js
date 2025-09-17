// services/pdfIngest.js
import fs from "fs";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { v4 as uuidv4 } from "uuid";
import { HfInference } from "@huggingface/inference";
import faiss from "faiss-node";

const hf = new HfInference(process.env.HF_API_KEY);
let index = null;
let documents = {}; // store metadata

export async function initFaiss(dim = 384) {
  index = new faiss.IndexFlatL2(dim); // L2 distance
  console.log("FAISS index created with dimension:", dim);
}

export async function addToFaiss(vectors, payloads) {
  if (!index) throw new Error("FAISS index not initialized");

  const vectorsArray = vectors.map((v) => Float32Array.from(v));
  const numAdded = vectorsArray.length;

  index.add(vectorsArray);

  // keep metadata by internal id
  const startId = Object.keys(documents).length;
  vectorsArray.forEach((_, i) => {
    documents[startId + i] = payloads[i];
  });

  console.log(`Added ${numAdded} vectors to FAISS`);
}

export async function searchFaiss(queryVector, k = 5) {
  if (!index) throw new Error("FAISS index not initialized");

  const result = index.search([Float32Array.from(queryVector)], k);
  const ids = result.labels[0];
  const scores = result.distances[0];

  return ids.map((id, i) => ({
    id,
    score: scores[i],
    payload: documents[id],
  }));
}

export async function getEmbedding(text) {
  const res = await hf.featureExtraction({
    model: "sentence-transformers/all-MiniLM-L6-v2",
    inputs: text,
  });
  return res; // 384-d float array
}

function chunkText(text, chunkSize = 300) {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(" "));
  }
  return chunks;
}

export async function ingestPDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const pdfData = await pdf(dataBuffer);
  const fullText = pdfData.text;

  const chunks = chunkText(fullText, 300);
  const vectors = [];
  const payloads = [];
  console.log("before embedding");
  for (const chunk of chunks) {
    const embedding = await getEmbedding(chunk);
    vectors.push(embedding);
    payloads.push({ id: uuidv4(), content: chunk, source: filePath });
  }
  console.log("after embedding");
  await initFaiss();
  console.log("after initializing faiss");
  console.log(payloads);
  await addToFaiss(vectors, payloads);
  console.log("after adding to faiss");

  return { chunks: chunks.length };
}
