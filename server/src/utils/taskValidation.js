export const taskStatuses = ["todo", "in-progress", "done"];
export const taskPriorities = ["low", "medium", "high"];

const editableFields = new Set(["title", "description", "status", "priority", "dueDate"]);

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputError";
    this.statusCode = 400;
  }
}

export function validateTaskInput(input, { partial = false } = {}) {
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
      throw new InputError("A task title is required.");
    }
    value.title = input.title.trim();
    if (value.title.length > 80) {
      throw new InputError("A task title can be at most 80 characters.");
    }
  }

  if (Object.hasOwn(input, "description")) {
    if (typeof input.description !== "string") {
      throw new InputError("Description must be text.");
    }
    value.description = input.description.trim();
    if (value.description.length > 280) {
      throw new InputError("A description can be at most 280 characters.");
    }
  }

  if (Object.hasOwn(input, "status")) {
    if (!taskStatuses.includes(input.status)) {
      throw new InputError("Status must be todo, in-progress, or done.");
    }
    value.status = input.status;
  }

  if (Object.hasOwn(input, "priority")) {
    if (!taskPriorities.includes(input.priority)) {
      throw new InputError("Priority must be low, medium, or high.");
    }
    value.priority = input.priority;
  }

  if (Object.hasOwn(input, "dueDate")) {
    if (input.dueDate === null || input.dueDate === "") {
      value.dueDate = null;
    } else {
      if (typeof input.dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) {
        throw new InputError("Due date must use YYYY-MM-DD format.");
      }
      const date = new Date(`${input.dueDate}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input.dueDate) {
        throw new InputError("Due date is not a valid calendar date.");
      }
      value.dueDate = date;
    }
  }

  return value;
}
