import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { json } from "body-parser";

dotenv.config();

const app = express();

// Middlewares
app.use(json());
app.use(
  cors({
    origin: ["http://localhost:3000", "http://192.168.100.39:3000"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }),
);
app.use(helmet());

// Health Check
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Tinder-Clone API" });
});

import authRoutes from "./routes/authRoutes";
import profileRoutes from "./routes/profileRoutes";
import matchRoutes from "./routes/matchRoutes";
import messageRoutes from "./routes/messageRoutes";

app.use("/auth", authRoutes);
app.use("/profile", profileRoutes);
app.use("/matches", matchRoutes);
app.use("/messages", messageRoutes);

export default app;
