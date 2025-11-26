import mongoose from "mongoose";

const readingSchema = new mongoose.Schema({
  value: { type: String, required: true },
  source: { type: String, enum: ['manual', 'ocr'], default: 'manual' },
  date: { type: Date, default: Date.now },
});


export default mongoose.model("Reading", readingSchema);
