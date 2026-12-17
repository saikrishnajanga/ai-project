import mongoose from "mongoose";
import { promptCategories } from "../utils/promptValidation.js";

const promptSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "A prompt title is required."],
      trim: true,
      maxlength: [80, "A prompt title can be at most 80 characters."]
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, "A description can be at most 240 characters."],
      default: ""
    },
    content: {
      type: String,
      required: [true, "Prompt content is required."],
      trim: true,
      maxlength: [12000, "Prompt content can be at most 12,000 characters."]
    },
    category: {
      type: String,
      enum: promptCategories,
      default: "Other"
    },
    tags: {
      type: [String],
      default: []
    },
    favorite: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

export default mongoose.model("Prompt", promptSchema);
