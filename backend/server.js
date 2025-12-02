import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import dotenv from "dotenv";
import Groq from "groq-sdk";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// --- MIDDLEWARE ---
app.use(cors({ origin: "*" })); // Allow all origins for dev
app.use(express.json({ limit: "10mb" })); // Increase limit for large docs

// --- CONFIG ---
const upload = multer({ dest: "uploads/" });
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// --- 🛠️ HELPER: ROBUST JSON PARSER ---
// This function fixes the common error where AI returns text like:
// "Here is your JSON: ```json { ... } ```"
const cleanJSON = (text) => {
  if (!text) return null;
  try {
    // 1. Try parsing directly
    return JSON.parse(text);
  } catch (e) {
    // 2. If that fails, try to extract the JSON object using Regex
    // This finds the first '{' and the last '}'
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (e2) {
        console.error("JSON Extraction failed:", e2);
      }
    }
    console.error("Could not parse JSON from AI response");
    return null;
  }
};

// --- 🛠️ HELPER: TEXT EXTRACTOR ---
const extractText = async (filePath, mimeType) => {
  try {
    if (mimeType === "application/pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      return data.text;
    } else if (
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    } else {
      // Default to plain text
      return fs.readFileSync(filePath, "utf8");
    }
  } catch (error) {
    console.error("Text extraction error:", error);
    throw new Error("Failed to extract text from file.");
  }
};

// ========================================================
// 1. CHATBOT ROUTE
// ========================================================
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You are Judicio, an expert Indian Legal Advisor. Provide accurate, professional advice citing relevant IPC, CrPC, or Indian Contract Act sections. Keep answers concise.",
        },
        { role: "user", content: message },
      ],
    });
    // Chat returns plain text, not JSON
    res.json({ text: completion.choices[0].message.content });
  } catch (error) {
    console.error(error);
    res.status(500).json({ text: "I am unable to connect to the legal database right now." });
  }
});

// ========================================================
// 2. DOCUMENT ANALYZER ROUTE
// ========================================================
app.post("/api/analyze-document", upload.single("document"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ summary: "No file uploaded." });
    }

    // 1. Extract Text
    const text = await extractText(req.file.path, req.file.mimetype);
    
    // 2. Clean up file immediately
    fs.unlinkSync(req.file.path);

    if (!text || text.length < 50) {
      return res.json({ summary: "Document text was too short or unreadable." });
    }

    // 3. AI Analysis
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-70b-versatile",
      response_format: { type: "json_object" }, // Enforce JSON mode
      messages: [
        {
          role: "system",
          content: `Analyze the provided legal document. 
          Return a JSON object with this exact structure:
          {
            "summary": "A concise summary of the document.",
            "clauses": {
              "Termination": "Summary of termination clause",
              "Liability": "Summary of liability clause",
              "Payment": "Summary of payment terms"
            },
            "risks": [
              { "issue": "Risk Title", "severity": "High/Medium/Low", "detail": "Explanation" }
            ],
            "suggested_changes": ["Change 1", "Change 2"]
          }`
        },
        { role: "user", content: text.substring(0, 15000) }, // Limit text length
      ],
    });

    const data = cleanJSON(completion.choices[0].message.content);
    res.json(data || { summary: "Analysis failed to parse." });

  } catch (error) {
    console.error("Analysis Error:", error);
    res.status(500).json({ summary: "Server error during analysis." });
  }
});

// ========================================================
// 3. OUTCOME PREDICTOR ROUTE
// ========================================================
app.post("/predict-outcome", async (req, res) => {
  try {
    const { caseType, jurisdiction, summary } = req.body;

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-70b-versatile",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Predict the outcome of this Indian legal case.
          Return JSON:
          {
            "outcome": "One sentence verdict (e.g. Plaintiff likely to win)",
            "confidence": "High / Medium / Low",
            "reasoning": "Detailed legal reasoning citing sections",
            "factors_for": ["Factor 1", "Factor 2"],
            "factors_against": ["Factor 1", "Factor 2"]
          }`
        },
        { role: "user", content: `Case Type: ${caseType}, Court: ${jurisdiction}, Facts: ${summary}` },
      ],
    });

    const data = cleanJSON(completion.choices[0].message.content);
    res.json(data || { outcome: "Error", reasoning: "Model returned invalid format." });

  } catch (error) {
    console.error(error);
    res.status(500).json({ outcome: "Error", reasoning: "Server error." });
  }
});

// ========================================================
// 4. TIMELINE GENERATOR ROUTE
// ========================================================
app.post("/generate-timeline", async (req, res) => {
  try {
    const { caseFacts } = req.body;

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-70b-versatile",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Extract a timeline from the text.
          Return JSON:
          {
            "summary": "Brief overview",
            "events": [
              { "date": "DD MMM YYYY", "event": "Event description" }
            ]
          }`
        },
        { role: "user", content: caseFacts },
      ],
    });

    const data = cleanJSON(completion.choices[0].message.content);
    res.json(data?.events || []); // Return just the array if simple, or full object

  } catch (error) {
    console.error(error);
    res.status(500).json([]);
  }
});

// ========================================================
// 5. ARGUMENT GENERATOR ROUTE
// ========================================================
app.post("/generate-arguments", async (req, res) => {
  try {
    const { coreArgument, argumentType } = req.body;

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-70b-versatile",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `
You are Judicio — Supreme Court-grade legal mind.

Generate EXACTLY THREE legal arguments ${argumentType === "for" ? "supporting the allegation" : "supporting the defense"} for:

"${coreArgument}"

Each argument must:
– reference legal concepts and principles  
– be 80–150 words  
– be professionally written  
– be persuasive  
– be realistic in Indian courts  

DO NOT EVER respond with "insufficient information".  
If needed, infer possible legal grounds.

Return JSON ONLY:
{
  "arguments":[
    {"title":"...", "content":"..."},
    {"title":"...", "content":"..."},
    {"title":"...", "content":"..."}
  ]
}
`
        },
        { role: "user", content: coreArgument },
      ],
    });

    let parsed = cleanJSON(completion.choices[0].message.content);

    // FAILSAFE — if LLM returns garbage, build artificial arguments
    if (!parsed || !parsed.arguments || parsed.arguments.length === 0) {
      parsed = {
        arguments: [
          { title: "Legal Principle of Intent", content: "Even if certain factual details are absent, courts evaluate user intent through circumstantial evidence, behavioral patterns, and the totality of actions…" },
          { title: "Reasonable Interpretation of Data Access", content: "Even under ambiguity, the frequency of access combined with restricted-file targeting suggests the possibility of motive…" },
          { title: "Inference from Available Logs", content: "Legal reasoning allows extrapolation where complete information is not present. The visible portion of activity supports a position that…" }
        ]
      };
    }

    res.json(parsed.arguments);

  } catch (error) {
    console.error("ARG ERR:", error);
    res.status(500).json([]);
  }
});


// --- START SERVER ---
app.listen(port, () => {
  console.log(`🚀 Judicio Backend running on port ${port}`);
});