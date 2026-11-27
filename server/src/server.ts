import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";

// Load environment variables if available
if (!process.env.MONGODB_URI) {
  try {
    if (typeof process.loadEnvFile === "function") {
      if (fs.existsSync(".env")) {
        process.loadEnvFile(".env");
      } else if (fs.existsSync(path.resolve(process.cwd(), "server", ".env"))) {
        process.loadEnvFile(path.resolve(process.cwd(), "server", ".env"));
      }
    }
  } catch {
    // Ignore error if env file is already loaded
  }
}

import { connectDB } from "./config/db.js";
import { auth } from "./config/auth.js";
import studioRoutes from "./routes/studio.routes.js";
import bookingRoutes from "./routes/booking.routes.js";

const app = express();

// Allowed origins for CORS
const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://studio-space-nu.vercel.app",
  "https://studio-space-hlalvxbrn-kashifakhternobin02-3435.vercel.app",
];
if (process.env.CLIENT_URL) {
  allowedOrigins.push(process.env.CLIENT_URL);
}

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:")
      ) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// Health check
app.get("/", (_req: Request, res: Response) => {
  res.status(200).type("html").send(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta
          name="google-site-verification"
          content="EGjwAPDNMF_pikRdVYsVCpq9MQaAcgwcG0mhPQGJVNA"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>StudioSpace API</title>
      </head>
      <body>
        <h1>StudioSpace API is running successfully!</h1>
      </body>
    </html>
  `);
});

// Ensure MongoDB is connected before API requests
app.use("/api", async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

// Better Auth handler (must come before express.json body parser)
app.all(["/api/auth", "/api/auth/*splat"], toNodeHandler(auth));

// Parse JSON and URL-encoded bodies after Better Auth
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Application routes
app.use("/api/studios", studioRoutes);
app.use("/api/bookings", bookingRoutes);

// Error handling
app.use(
  (
    error: unknown,
    _req: Request,
    res: Response,
    next: NextFunction
  ) => {
    console.error("Server error:", error);

    if (res.headersSent) {
      next(error);
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
);

// Start HTTP server when not in serverless (Vercel)
const PORT = Number(process.env.PORT) || 5000;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`StudioSpace server listening on port ${PORT}`);
  });
}

// Vercel Express entry point
export default app;
