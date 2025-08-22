import Poll from "../models/poll.js";
import QRCode from "qrcode";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";

const hash = (str) => crypto.createHash("sha256").update(str).digest("hex");

// -------------------- LIST POLLS --------------------
export const listPolls = async (req, res) => {
  try {
    const polls = await Poll.find();
    res.json(polls); //  JSON only
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// -------------------- CREATE POLL --------------------
export const createPoll = async (req, res) => {
  try {
    const { question, options, ttl, hideResultsUntilVoted } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required" });
    }

    // Quick-create: if options are not provided or empty, try splitting the question by delimiters
    let normalizedOptions = Array.isArray(options) ? options : [];
    if (!Array.isArray(options) || options.length === 0) {
      const delimiters = [",", "|", ";", "\n"]; // allowed delimiters
      const hasDelimiter = delimiters.some(d => question.includes(d));
      if (hasDelimiter) {
        const parts = question
          .split(/[,|;\n]/)
          .map(s => s.trim())
          .filter(Boolean);
        // First item as question if looks like a title + options pattern, else keep original question
        if (parts.length >= 3) {
          // Treat first as question, rest as options
          const [first, ...rest] = parts;
          if (first.length >= 3) {
            // overwrite question and set options
            req.body.question = first;
            normalizedOptions = rest.map(text => ({ text }));
          }
        } else {
          // If only two parts, use original question and treat parts as options
          normalizedOptions = parts.map(text => ({ text }));
        }
      }
    }

    // Ensure options array of objects with text
    if (normalizedOptions.length === 0 && Array.isArray(options)) {
      normalizedOptions = options;
    }
    const optionTexts = (normalizedOptions || []).map(opt => (typeof opt === "string" ? opt : opt?.text)).filter(Boolean);
    if (optionTexts.length < 2 || optionTexts.length > 4) {
      return res.status(400).json({ error: "Provide 2–4 options only" });
    }

    const poll = new Poll({
      question: req.body.question || question,
      options: optionTexts.map((text) => ({ text, votes: 0 })),
      ttl: ttl ? parseInt(ttl) : 24 * 60 * 60 * 1000, // expect ttl in ms or set default 24h
      createdAt: new Date(),
      hideResultsUntilVoted: Boolean(hideResultsUntilVoted),
    });

    await poll.save();

    // Use dynamic hostname for production
    const host = req.get('host') || `localhost:${process.env.PORT || 5000}`;
    const protocol = req.protocol || 'http';
    const pollUrl = `${protocol}://${host}/poll/${poll._id}`;

    const qrCodeData = await QRCode.toDataURL(pollUrl);

    res.json({ poll, pollUrl, qrCodeData });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// -------------------- VIEW POLL --------------------
export const viewPoll = async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).json({ error: "Poll not found" });

    const now = new Date();
    const expired = now - poll.createdAt > (poll.ttl ?? 24 * 60 * 60 * 1000);

    const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
    const barWidths = poll.options.map((opt) =>
      totalVotes ? ((opt.votes / totalVotes) * 100).toFixed(1) : 0
    );

    let autoInsight = "";
    if (totalVotes >= 20) {
      const topOption = poll.options.reduce((a, b) => (a.votes > b.votes ? a : b));
      const pct = ((topOption.votes / totalVotes) * 100).toFixed(1);
      autoInsight = `${topOption.text} leads with ${pct}%`;
    }

    const host = req.get('host') || `localhost:${process.env.PORT || 5000}`;
    const protocol = req.protocol || 'http';

    res.json({
      poll,
      expired,
      totalVotes,
      barWidths,
      autoInsight,
      hideResultsUntilVoted: !!poll.hideResultsUntilVoted,
      qrCodeData: await QRCode.toDataURL(`${protocol}://${host}/poll/${poll._id}`),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// -------------------- VOTE POLL --------------------
export const votePoll = async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).json({ error: "Poll not found" });

    const { option, idempotencyKey } = req.body;
    if (option === undefined || option === null) {
      return res.status(400).json({ error: "Option index is required" });
    }

    // Check type of ttl and default carefully
    const ttl = typeof poll.ttl === "number" ? poll.ttl : 24 * 60 * 60 * 1000;

    const now = new Date();

    if (now - poll.createdAt > ttl)
      return res.status(403).json({ error: "Poll expired" });

    if (!idempotencyKey)
      return res.status(400).json({ error: "Invalid vote: missing idempotencyKey" });

    // Initialize arrays if undefined
    poll.idempotencyKeys = Array.isArray(poll.idempotencyKeys) ? poll.idempotencyKeys : [];
    poll.fingerprints = Array.isArray(poll.fingerprints) ? poll.fingerprints : [];

    if (poll.idempotencyKeys.includes(idempotencyKey)) {
      return res.status(400).json({ error: "Already voted (idempotency key)" });
    }

    const fingerprint = hash(req.ip + (req.get("user-agent") || ""));
    if (poll.fingerprints.includes(fingerprint)) {
      return res.status(400).json({ error: "Already voted (device fingerprint)" });
    }

    if (!poll.options[option]) {
      return res.status(400).json({ error: "Invalid option index" });
    }

    // Simple rate-limit: disallow > 1 vote per fingerprint per 30 seconds globally
    const RATE_LIMIT_WINDOW_MS = 30 * 1000;
    poll._rateLimit = poll._rateLimit || {};
    const nowMs = Date.now();
    const last = poll._rateLimit[fingerprint] || 0;
    if (nowMs - last < RATE_LIMIT_WINDOW_MS) {
      return res.status(429).json({ error: "Too many requests. Please wait a moment." });
    }

    poll.options[option].votes += 1;
    poll.idempotencyKeys.push(idempotencyKey);
    poll.fingerprints.push(fingerprint);
    poll._rateLimit[fingerprint] = nowMs;
    await poll.save();

    res.json({ success: true, poll });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};
