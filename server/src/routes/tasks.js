import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { InputError, taskStatuses, validateTaskInput } from "../utils/taskValidation.js";

const router = Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new InputError("Task ID is invalid.");
  }
}

router.get("/", async (req, res) => {
  const { status, q } = req.query;
  const filter = {};

  if (status && status !== "all") {
    if (!taskStatuses.includes(status)) {
      throw new InputError("Status filter is invalid.");
    }
    filter.status = status;
  }

  if (q !== undefined) {
    if (typeof q !== "string" || q.length > 100) {
      throw new InputError("Search text must be 100 characters or fewer.");
    }
    const search = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ title: search }, { description: search }];
  }

  const tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ data: tasks });
});

router.post("/", async (req, res) => {
  const task = await Task.create(validateTaskInput(req.body));
  res.status(201).json({ data: task });
});

router.patch("/:id", async (req, res) => {
  validateId(req.params.id);
  const changes = validateTaskInput(req.body, { partial: true });
  const task = await Task.findByIdAndUpdate(req.params.id, changes, {
    new: true,
    runValidators: true
  });

  if (!task) {
    return res.status(404).json({ error: { message: "Task not found." } });
  }
  res.json({ data: task });
});

router.delete("/:id", async (req, res) => {
  validateId(req.params.id);
  const task = await Task.findByIdAndDelete(req.params.id);

  if (!task) {
    return res.status(404).json({ error: { message: "Task not found." } });
  }
  res.status(204).end();
});

export default router;
