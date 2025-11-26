import express from "express";
import {  createReadingFromImage, createReading, getReadings, updateReading, deleteReading, getReading, getLatestReading,  upload} from "../controllers/readingController.js";

const router = express.Router();

// CRUD routes
router.post("/", createReading);           // POST /api/readings
router.get("/", getReadings);               // GET /api/readings
router.get("/latest", getLatestReading);    // GET /api/readings/latest
router.get("/:id", getReading);             // GET /api/readings/:id
router.put("/:id", updateReading);          // PUT /api/readings/:id
router.delete("/:id", deleteReading);       // DELETE /api/readings/:id
router.post('/image', upload.single('image'), createReadingFromImage);

export default router;
