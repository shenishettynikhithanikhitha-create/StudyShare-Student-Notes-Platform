const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    uploaderName: { type: String, trim: true, maxlength: 60, default: "Anonymous" },
    // The user who uploaded the note (notes created before login existed have none)
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    fileName: { type: String, required: true }, // name on disk in /uploads
    originalName: { type: String, default: "notes.pdf" },
    fileSize: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);
