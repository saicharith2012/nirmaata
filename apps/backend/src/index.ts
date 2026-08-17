import express from "express";
import { env } from "./utils/env";
import { app_name } from "@nirmaata/common/constants";

const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).send(`${app_name} API server is up and running.`);
});

app.listen(env.PORT, () => {
  console.log(`${app_name} API Server running on port ${env.PORT}`);
});
