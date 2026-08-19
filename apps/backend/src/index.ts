import express from "express";
import { env } from "./utils/env";
import { app_name } from "@nirmaata/common/constants";
import authRouter from "./auth/auth.routes";
import cookieParser from "cookie-parser"

const app = express();

app.use(express.json());

app.use(cookieParser())

app.get("/health", (req, res) => {
  res.status(200).send(`${app_name} API server is up and running.`);
});

app.use("/api/v1/auth", authRouter);

app.listen(env.PORT, () => {
  console.log(`${app_name} API Server running on port ${env.PORT}`);
});
