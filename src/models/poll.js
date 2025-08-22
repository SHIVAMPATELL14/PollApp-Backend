import mongoose from "mongoose";

const optionSchema = new mongoose.Schema({
  text: String,
  votes: { type: Number, default: 0 },
});

const pollSchema = new mongoose.Schema({
  question: { type: String, required: true, maxlength: 120 },
  options: [optionSchema],
  ttl: { type: Number, default: 24 * 60 * 60 * 1000 }, // 24h in ms
  createdAt: { type: Date, default: Date.now },
  idempotencyKeys: { type: [String], default: [] },
  fingerprints: { type: [String], default: [] },
  hideResultsUntilVoted: { type: Boolean, default: false },
});

export default mongoose.model("Poll", pollSchema);
