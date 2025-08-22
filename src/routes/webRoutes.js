import express from "express";
import {
  listPolls,
  createPoll,
  viewPoll,
  votePoll
} from "../controllers/pollController.js";

import Poll from "../models/poll.js";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

router.get("/", listPolls);
router.post("/poll/add", createPoll);
router.get("/poll/:id", viewPoll);
router.post("/poll/:id/vote", votePoll);

// Creator management route
router.get("/creator", async (req, res) => {
  try {
    const polls = await Poll.find().sort({ createdAt: -1 }).limit(10);
    res.json({
      message: "Creator Dashboard",
      totalPolls: polls.length,
      recentPolls: polls.map(poll => ({
        id: poll._id,
        question: poll.question,
        createdAt: poll.createdAt,
        totalVotes: poll.options.reduce((sum, opt) => sum + opt.votes, 0),
        shareUrl: `${req.protocol}://${req.get('host')}/poll/${poll._id}`,
        ogUrl: `${req.protocol}://${req.get('host')}/api/og/poll/${poll._id}`
      }))
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch creator data" });
  }
});

// SSE (for live results)
router.get("/poll/:id/results-stream", async (req, res) => {
  const poll = await Poll.findById(req.params.id);
  if (!poll) return res.status(404).json({ error: "Poll not found" });

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive"
  });
  res.flushHeaders();

  const sendPoll = async () => {
    const updatedPoll = await Poll.findById(req.params.id);
    const data = {
      options: updatedPoll.options.map(o => ({ text: o.text, votes: o.votes })),
      totalVotes: updatedPoll.options.reduce((sum, o) => sum + o.votes, 0)
    };
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  sendPoll();
  const interval = setInterval(sendPoll, 3000);

  req.on("close", () => clearInterval(interval));
});

export default router;

// Basic OG meta for WhatsApp/Twitter previews when bots hit /poll/:id
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

router.get("/og/poll/:id", async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).send("Not found");

    const host = req.get('host') || `localhost:${process.env.PORT || 5000}`;
    const protocol = req.protocol || 'http';
    const pollUrl = `${protocol}://${host}/poll/${poll._id}`;

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${poll.question}</title>
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${poll.question}" />
    <meta property="og:description" content="Vote now. Anonymous, one vote per device." />
    <meta property="og:url" content="${pollUrl}" />
    <meta property="og:image" content="${protocol}://${host}/favicon.ico" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${poll.question}" />
    <meta name="twitter:description" content="Vote now. Anonymous, one vote per device." />
    <meta name="twitter:image" content="${protocol}://${host}/favicon.ico" />
    <meta http-equiv="refresh" content="0;url=${pollUrl}" />
  </head>
  <body>Redirecting to <a href="${pollUrl}">${pollUrl}</a></body>
 </html>`;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(html);
  } catch (e) {
    return res.status(500).send("Server error");
  }
});
