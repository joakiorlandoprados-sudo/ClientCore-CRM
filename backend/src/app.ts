import "reflect-metadata";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env";
import { authenticate } from "./middlewares/authenticate";
import { errorHandler } from "./middlewares/error-handler";
import { notFoundHandler } from "./middlewares/not-found";
import { authRouter } from "./modules/auth/auth.routes";
import { usersRouter } from "./modules/users/users.routes";
import { clientsRouter } from "./modules/clients/clients.routes";
import { contactsRouter } from "./modules/contacts/contacts.routes";
import { dealsRouter } from "./modules/deals/deals.routes";
import { tasksRouter } from "./modules/tasks/tasks.routes";
import { notesRouter } from "./modules/notes/notes.routes";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes";

export const app = express();

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true
  })
);

// Rate limiting for auth endpoints (more strict)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, data: null, message: "Too many requests from this IP, please try again later." }
});

// General rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, data: null, message: "Too many requests, please try again later." }
);

app.use(express.json({ limit: "1mb" }));

// Apply rate limiting
app.use("/api/auth", authLimiter);
app.use(generalLimiter);

app.get("/api/health", async (_req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      data: {
        status: "ok",
        timestamp: new Date().toISOString(),
        services: {
          database: "connected",
          api: "running"
        }
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      data: null,
      message: "Service unavailable",
      details: { error: error.message }
    });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/users", authenticate, usersRouter);
app.use("/api/clients", authenticate, clientsRouter);
app.use("/api/contacts", authenticate, contactsRouter);
app.use("/api/deals", authenticate, dealsRouter);
app.use("/api/tasks", authenticate, tasksRouter);
app.use("/api/notes", authenticate, notesRouter);
app.use("/api/dashboard", authenticate, dashboardRouter);

app.use(notFoundHandler);
app.use(errorHandler);
