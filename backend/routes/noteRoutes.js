const express = require("express");
const auth = require("../middleware/auth");
const { uploadPdf } = require("../middleware/upload");
const {
  getNotes,
  getStats,
  getNote,
  downloadNote,
  createNote,
  updateNote,
  deleteNote,
} = require("../controllers/noteController");

const router = express.Router();

// Public: anyone can browse and download
router.get("/", getNotes);
router.get("/stats", getStats);
router.get("/:id/download", downloadNote);
router.get("/:id", getNote);

// Login required
router.post("/", auth, uploadPdf, createNote);
router.put("/:id", auth, uploadPdf, updateNote);
router.delete("/:id", auth, deleteNote);

module.exports = router;
