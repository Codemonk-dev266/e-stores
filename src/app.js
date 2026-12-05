// app.js
import express from "express";
import cors from "cors";
import morgan from "morgan";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();
app.use(cors({ origin: [process.env.CLIENT_URL, "https:nparts.vercel.app"] }));
app.use(express.json());
app.use(morgan("dev"));
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);
export default app;
