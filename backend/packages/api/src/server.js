import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import { connectDb } from "./db.js";
import itemsRouter from "./routes/items.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/items", itemsRouter);

const port = process.env.PORT || 5001;
connectDb()
  .then(() => {
    app.listen(port, () => console.log(`[API] http://localhost:${port}`));
  })
  .catch((err) => {
    console.error("DB connection failed:", err);
    process.exit(1);
  });
