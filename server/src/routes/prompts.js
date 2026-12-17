import { Router } from "express";
import mongoose from "mongoose";
import Prompt from "../models/Prompt.js";
import { InputError, promptCategories, validateOptimizeInput, validatePromptInput } from "../utils/promptValidation.js";

const router = Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new InputError("Prompt ID is invalid.");
  }
}

router.post("/optimize", async (req, res) => {
  const { content, goal } = validateOptimizeInput(req.body);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: { message: "AI improvement is unavailable. Add GEMINI_API_KEY to server/.env to enable it." }
    });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: [
                "Improve the following reusable AI prompt. Return only the revised prompt, with no preamble or explanation.",
                goal ? `Improvement goal: ${goal}` : "",
                "Preserve any {{variable}} placeholders exactly.",
                "Prompt to improve:",
                content
              ].filter(Boolean).join("\n\n")
            }]
          }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 4096 }
        }),
        signal: AbortSignal.timeout(25000)
      }
    );
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return res.status(504).json({ error: { message: "The AI provider took too long to respond. Try again." } });
    }
    console.error("Could not reach Gemini:", error.message);
    return res.status(502).json({ error: { message: "Could not reach the AI provider. Try again shortly." } });
  }

  if (!response.ok) {
    console.error(`Gemini returned HTTP ${response.status}.`);
    const status = response.status === 429 ? 503 : 502;
    return res.status(status).json({
      error: { message: response.status === 429
        ? "The AI provider is rate-limiting requests. Try again shortly."
        : "The AI provider rejected the request. Check the API key and model settings." }
    });
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return res.status(502).json({ error: { message: "The AI provider returned an unreadable response." } });
  }

  const optimizedContent = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!optimizedContent) {
    return res.status(502).json({ error: { message: "The AI provider returned no improved prompt." } });
  }
  res.json({ data: { content: optimizedContent } });
});

router.get("/", async (req, res) => {
  const { q, category, favorites } = req.query;
  const filter = {};

  if (category && category !== "all") {
    if (typeof category !== "string" || !promptCategories.includes(category)) {
      throw new InputError("Category filter is invalid.");
    }
    filter.category = category;
  }
  if (favorites === "true") filter.favorite = true;
  if (favorites !== undefined && favorites !== "true" && favorites !== "false") {
    throw new InputError("Favorites filter is invalid.");
  }
  if (q !== undefined) {
    if (typeof q !== "string" || q.length > 100) {
      throw new InputError("Search text must be 100 characters or fewer.");
    }
    const search = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ title: search }, { description: search }, { content: search }, { tags: search }];
  }

  const prompts = await Prompt.find(filter).sort({ updatedAt: -1 }).lean();
  res.json({ data: prompts });
});

router.post("/", async (req, res) => {
  const prompt = await Prompt.create(validatePromptInput(req.body));
  res.status(201).json({ data: prompt });
});

router.patch("/:id", async (req, res) => {
  validateId(req.params.id);
  const changes = validatePromptInput(req.body, { partial: true });
  const prompt = await Prompt.findByIdAndUpdate(req.params.id, changes, {
    new: true,
    runValidators: true
  });

  if (!prompt) {
    return res.status(404).json({ error: { message: "Prompt not found." } });
  }
  res.json({ data: prompt });
});

router.delete("/:id", async (req, res) => {
  validateId(req.params.id);
  const prompt = await Prompt.findByIdAndDelete(req.params.id);

  if (!prompt) {
    return res.status(404).json({ error: { message: "Prompt not found." } });
  }
  res.status(204).end();
});

export default router;
