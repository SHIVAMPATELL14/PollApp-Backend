import mongoose from "mongoose";

const voteSchema = new mongoose.Schema({
  pollId: { type: mongoose.Schema.Types.ObjectId, ref: "Poll" },
  optionId: String,
  fingerprint: String, // IP + UA hash
  createdAt: { type: Date, default: Date.now }
});

const Vote = mongoose.model("Vote", voteSchema);
export default Vote;
