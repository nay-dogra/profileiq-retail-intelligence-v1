import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "2mb" }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

const SYSTEM_GUARDRAIL = `You are a senior retail intelligence analyst advising store managers and merchandisers at mid-size offline fashion chains in India.
STRICT DATA INTEGRITY RULES:
1. Base every observation and recommendation strictly on the validated numerical digest provided.
2. NEVER invent numbers, customer identities, personal identifiers, transaction dates, or unrecorded products.
3. CRITICAL SCHEMA CONSTRAINT: Sales_Lines is aggregate product-level sales data without Customer_ID or transaction date. NEVER attribute aggregate product sales to individual customers or claim a specific customer bought specific SKUs.
4. Campaign attribution constraint: Purchase_After_Response = Yes indicates a purchase recorded after a campaign response, NOT proven causal attribution.
5. Inventory constraint: Inventory_Snapshot is illustrative reference data—explicitly state when an insight relies on illustrative inventory metrics.
6. Use Indian Rupees (₹ / INR) and practical offline Indian apparel retail terminology.`;

app.post("/api/ai/insights", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to generate AI insights.",
      });
      return;
    }

    const { metricsDigest, focusTopic } = req.body ?? {};
    if (!metricsDigest || typeof metricsDigest !== "object") {
      res.status(400).json({ error: "Missing validated metricsDigest payload." });
      return;
    }

    const prompt = `Analyse the following validated ProfileIQ retail metrics digest (strictly aggregated, zero PII).
${focusTopic ? `Specific Focus Request: ${String(focusTopic).slice(0, 300)}` : ""}

Validated Metrics Payload:
${JSON.stringify(metricsDigest, null, 2)}

Generate an executive store manager summary and structured recommendations covering:
1. Customer segment explanations
2. Retention and win-back recommendations
3. Promotional targeting suggestions
4. Product preference insights (comparing stated preferences vs aggregate sales without linking them at customer level)
5. Store manager summaries
6. Business action recommendations

For EVERY recommendation item, provide:
- category (one of: "Segment Explanation", "Retention & Win-Back", "Promotional Targeting", "Product Preference", "Store Operations", "Business Action")
- title
- observation (what the data shows)
- supportingEvidence (exact metrics cited from the input)
- businessInterpretation (what it means for offline fashion retail)
- suggestedAction (concrete operational next step)
- confidenceIndicator (e.g., "High · Customer-Linked Data", "Medium · Aggregate POS Data", or "Illustrative · Inventory Snapshot")`;

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction: SYSTEM_GUARDRAIL,
      input: prompt,
      store: false,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            storeManagerSummary: {
              type: "string",
              description: "Concise 3-4 sentence executive briefing citing exact numbers.",
            },
            insights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: { type: "string" },
                  title: { type: "string" },
                  observation: { type: "string" },
                  supportingEvidence: { type: "string" },
                  businessInterpretation: { type: "string" },
                  suggestedAction: { type: "string" },
                  confidenceIndicator: { type: "string" },
                },
                required: [
                  "category",
                  "title",
                  "observation",
                  "supportingEvidence",
                  "businessInterpretation",
                  "suggestedAction",
                  "confidenceIndicator",
                ],
              },
            },
            dataCaveats: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["storeManagerSummary", "insights", "dataCaveats"],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: "Gemini returned an empty response." });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({
      ...parsed,
      generatedAt: new Date().toISOString(),
      model: "gemini-4-hydrogen",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to generate AI insights.";
    console.error("AI insights error:", err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/ai/customer-brief", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to generate customer summaries.",
      });
      return;
    }

    const { anonymisedProfile } = req.body ?? {};
    if (!anonymisedProfile || typeof anonymisedProfile !== "object") {
      res.status(400).json({ error: "Missing anonymisedProfile payload." });
      return;
    }

    const prompt = `Generate a grounded Customer 360 store-associate summary and suggested store action from ONLY these non-PII behavioural & preference fields.
CRITICAL: Do NOT invent any individual purchases, line-item products bought, or rupee spend history—Sales_Lines has no Customer_ID. Focus strictly on recorded visit frequency, retention status, stated category/price-band preferences, campaign response history, and recorded feedback.

Anonymised Customer Attributes:
${JSON.stringify(anonymisedProfile, null, 2)}`;

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      system_instruction: SYSTEM_GUARDRAIL,
      input: prompt,
      store: false,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            customerSummary: { type: "string" },
            retentionAssessment: { type: "string" },
            promotionalGuidance: { type: "string" },
            suggestedStoreAction: { type: "string" },
            dataScopeNote: { type: "string" },
          },
          required: [
            "customerSummary",
            "retentionAssessment",
            "promotionalGuidance",
            "suggestedStoreAction",
            "dataScopeNote",
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: "Gemini returned an empty response." });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({
      ...parsed,
      generatedAt: new Date().toISOString(),
      model: "gemini-4-hydrogen",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to generate customer summary.";
    console.error("AI customer brief error:", err);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ProfileIQ server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
