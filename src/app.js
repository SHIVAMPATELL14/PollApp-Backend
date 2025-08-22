import express from "express";
import dotenv from "dotenv";
import connectDB from "./db/connectDb.js";
import webRoutes from "./routes/webRoutes.js";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// CORS configuration for production
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://poll-app-sable.vercel.app",
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// Mount API routes globally (do it once here)
app.use("/api", webRoutes);

// Backend root route for API or health check
app.get('/', (req, res, next) => {
  if (req.accepts('json')) {
    // Respond with backend JSON status if JSON is preferred
    res.json({ message: 'Poll App Backend is live' });
  } else {
    // Otherwise pass to next (React frontend serving)
    next();
  }
});

// Serve React app static files from client/dist
app.use(express.static(path.join(__dirname, "../client/dist")));

// Serve React index.html on all other non-API routes (frontend routing)
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "../client/dist/index.html"));
});

// Connect DB and start server
connectDB().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
});
