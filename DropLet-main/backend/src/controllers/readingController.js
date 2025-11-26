import Reading from "../models/Reading.js";
import multer from "multer";
import sharp from "sharp";
import Tesseract from 'tesseract.js';

const storage = multer.memoryStorage();
export const upload = multer({ storage });

// --- Create manual reading ---
export const createReading = async (req, res) => {
  try {
    const { value } = req.body;
    if (!/^\d{8}$/.test(value)) {
      return res.status(400).json({ message: "Value must be exactly 8 digits." });
    }

    const reading = new Reading({ value, source: "manual" });
    await reading.save();
    res.status(201).json(reading);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// --- Create reading from image ---
export const createReadingFromImage = async (req, res) => {
  try {
    // preprocess image
    const buffer = await sharp(req.file.buffer)
      .resize({ width: 1200 })   // larger
  .grayscale()
  .threshold(120)            // binarize (black & white)
  .toBuffer();

    // run OCR
    const { data: { text } } = await Tesseract.recognize(buffer, 'eng', {
  tessedit_char_whitelist: '0123456789'
});


    console.log('Raw OCR text:', text); // 👀 Debug log

    let digits = text.replace(/\D/g, '');

    // handle 7-digit OCR mistake
    if (digits.length === 7) {
      digits = digits.padStart(8, '0');
    }

    if (digits.length !== 8) {
      return res.status(400).json({
        message: 'OCR could not detect 8-digit reading',
        digits,
      });
    }

    // By default the OCR endpoint only returns the detected digits and DOES NOT persist them.
    // This prevents duplicate records when the client uploads an image to detect digits and
    // later sends a separate save request. If the caller explicitly wants the server to
    // persist the reading immediately, pass the query param `?save=true`.
    if (req.query && req.query.save === 'true') {
      const reading = new Reading({ value: digits, source: 'ocr' });
      await reading.save();
      return res.status(201).json({ message: 'Reading saved', data: reading });
    }

    // Return detected digits without saving
    return res.status(200).json({ message: 'OCR detected', digits, data: { value: digits } });

  } catch (error) {
    console.error('OCR error:', error);
    res.status(500).json({
      message: `Server error: ${error.message}`,
    });
  }
};

// --- Get all readings ---
export const getReadings = async (req, res) => {
  try {
    const readings = await Reading.find().sort({ date: -1 });
    res.status(200).json(readings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching readings", error });
  }
};
export const getReading = async (req, res) => {
  try {
    const { id } = req.params;
    const reading = await Reading.findById(id);
    if (!reading) return res.status(404).json({ message: "Reading not found" });
    res.json(reading);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- Update reading ---
export const updateReading = async (req, res) => {
  try {
    const { id } = req.params;
    const { value } = req.body;

    if (!/^\d{8}$/.test(value)) {
      return res.status(400).json({ message: "Value must be exactly 8 digits." });
    }

    const updated = await Reading.findByIdAndUpdate(
      id,
      { value },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Reading not found." });
    }

    res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// --- Delete reading ---
export const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Reading.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Reading not found." });
    }

    res.status(200).json({ message: "Reading deleted successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// --- Get latest reading ---
export const getLatestReading = async (_req, res) => {
  try {
    const latestReading = await Reading.findOne().sort({ date: -1 });

    if (!latestReading) {
      return res.status(404).json({ message: "No readings found." });
    }

    const numericValue = parseInt(latestReading.value, 10);

    if (Number.isNaN(numericValue)) {
      return res.status(500).json({ message: "Latest reading value is invalid." });
    }

    res.status(200).json({
      data: {
        id: latestReading._id.toString(),
        value: numericValue,
        originalValue: latestReading.value,
        source: latestReading.source,
        date: latestReading.date,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching latest reading: " + error.message });
  }
};

