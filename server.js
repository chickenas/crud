import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import Item from "./models/Item.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/crud_template";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.static(__dirname));

app.get("/api/items", async (request, response, next) => {
  try {
    const items = await Item.find().sort({ updatedAt: -1 }).lean({ virtuals: true });
    response.json(items.map(serializeItem));
  } catch (error) {
    next(error);
  }
});

app.post("/api/items", async (request, response, next) => {
  try {
    const item = await Item.create(request.body);
    response.status(201).json(serializeItem(item));
  } catch (error) {
    next(error);
  }
});

app.put("/api/items/:id", async (request, response, next) => {
  try {
    const item = await Item.findByIdAndUpdate(request.params.id, request.body, {
      new: true,
      runValidators: true,
    });

    if (!item) {
      response.status(404).json({ message: "Item not found" });
      return;
    }

    response.json(serializeItem(item));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/items/:id", async (request, response, next) => {
  try {
    const item = await Item.findByIdAndDelete(request.params.id);

    if (!item) {
      response.status(404).json({ message: "Item not found" });
      return;
    }

    response.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((error, request, response, next) => {
  console.error(error);
  response.status(500).json({ message: "Something went wrong on the server." });
});

await mongoose.connect(mongoUri);

app.listen(port, () => {
  console.log(`Express CRUD template running at http://localhost:${port}`);
});

function serializeItem(item) {
  const plainItem = typeof item.toObject === "function" ? item.toObject() : item;

  return {
    id: String(plainItem._id),
    name: plainItem.name,
    description: plainItem.description,
    status: plainItem.status,
    createdAt: plainItem.createdAt,
    updatedAt: plainItem.updatedAt,
  };
}
