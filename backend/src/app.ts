import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { apiRouter } from "./routes/index.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // Render puts one proxy in front of your app

  const origins = env.CLIENT_ORIGIN.split(",").map((o) => o.trim());
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", apiRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
