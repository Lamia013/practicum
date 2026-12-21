import express from "express";
import type { Application, Request, Response } from "express";

const app: Application = express();

app.get("/", (req: Request, res: Response) => {
    res.send("Hello World");
});

app.use(express.json());

import cors from "cors";
app.use(cors());

export default app;