export const promptCategories = ["Writing", "Coding", "Research", "Productivity", "Marketing", "Other"];

const editableFields = new Set(["title", "description", "content", "category", "tags", "favorite"]);

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputError";
    this.statusCode = 400;
  }
}

export function validatePromptInput(input, { partial = false } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new InputError("Request body must be an object.");
  }

  const keys = Object.keys(input);
  if (keys.some((key) => !editableFields.has(key))) {
    throw new InputError("Request contains an unsupported field.");
  }
  if (partial && keys.length === 0) {
    throw new InputError("Provide at least one field to update.");
  }

  const value = {};

  if (!partial || Object.hasOwn(input, "title")) {
    if (typeof input.title !== "string" || !input.title.trim()) {
      throw new InputError("A prompt title is required.");
    }
    value.title = input.title.trim();
    if (value.title.length > 80) {
      throw new InputError("A prompt title can be at most 80 characters.");
    }
  }

  if (!partial || Object.hasOwn(input, "content")) {
    if (typeof input.content !== "string" || !input.content.trim()) {
      throw new InputError("Prompt content is required.");
    }
    value.content = input.content.trim();
    if (value.content.length > 12000) {
      throw new InputError("Prompt content can be at most 12,000 characters.");
    }
  }

  if (Object.hasOwn(input, "description")) {
    if (typeof input.description !== "string") {
      throw new InputError("Description must be text.");
    }
    value.description = input.description.trim();
    if (value.description.length > 240) {
      throw new InputError("A description can be at most 240 characters.");
    }
  }

  if (Object.hasOwn(input, "category")) {
    if (!promptCategories.includes(input.category)) {
      throw new InputError("Choose a supported prompt category.");
    }
    value.category = input.category;
  }

  if (Object.hasOwn(input, "tags")) {
    if (!Array.isArray(input.tags) || input.tags.length > 8) {
      throw new InputError("Add no more than 8 prompt tags.");
    }
    if (input.tags.some((tag) => typeof tag !== "string" || tag.trim().length > 24)) {
      throw new InputError("Each tag must be text no longer than 24 characters.");
    }
    value.tags = [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))];
  }

  if (Object.hasOwn(input, "favorite")) {
    if (typeof input.favorite !== "boolean") {
      throw new InputError("Favorite must be true or false.");
    }
    value.favorite = input.favorite;
  }

  return value;
}

export function validateOptimizeInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new InputError("Request body must be an object.");
  }
  if (Object.keys(input).some((key) => !["content", "goal"].includes(key))) {
    throw new InputError("Request contains an unsupported field.");
  }
  if (typeof input.content !== "string" || !input.content.trim()) {
    throw new InputError("Prompt content is required for optimization.");
  }
  if (input.content.length > 12000) {
    throw new InputError("Prompt content can be at most 12,000 characters.");
  }
  if (input.goal !== undefined && (typeof input.goal !== "string" || input.goal.length > 300)) {
    throw new InputError("Improvement goal must be text no longer than 300 characters.");
  }
  return { content: input.content.trim(), goal: input.goal?.trim() || "" };
}
