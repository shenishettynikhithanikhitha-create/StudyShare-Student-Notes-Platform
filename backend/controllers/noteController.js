const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Note = require("../models/Note");
const { UPLOAD_DIR } = require("../middleware/upload");

const clean = (value) => String(value ?? "").trim();
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const removeFile = (fileName) => {
  if (!fileName) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(fileName)), () => {});
};

const validateFields = ({ title, subject, description, uploaderName }) => {
  if (!title) return "Title is required";
  if (!subject) return "Subject is required";
  if (title.length > 120) return "Title must be 120 characters or fewer";
  if (subject.length > 60) return "Subject must be 60 characters or fewer";
  if (description.length > 1000) return "Description must be 1000 characters or fewer";
  if (uploaderName.length > 60) return "Name must be 60 characters or fewer";
  return null;
};

const checkId = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid note id" });
    return false;
  }
  return true;
};

// A note can be changed by its owner. Notes made before login existed have no owner.
const canModify = (note, userId) => !note.owner || String(note.owner) === String(userId);

exports.getNotes = async (req, res, next) => {
  try {
    const search = clean(req.query.search);
    const subject = clean(req.query.subject);
    const filter = {};

    if (subject) filter.subject = new RegExp(`^${escapeRegex(subject)}$`, "i");
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: rx }, { subject: rx }, { description: rx }];
    }

    const notes = await Note.find(filter).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    next(error);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const [total, subjects] = await Promise.all([
      Note.countDocuments(),
      Note.distinct("subject"),
    ]);
    const seen = new Map();
    subjects.forEach((s) => {
      if (!seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), s);
    });
    const list = [...seen.values()].sort((a, b) => a.localeCompare(b));
    res.json({ total, subjects: list });
  } catch (error) {
    next(error);
  }
};

exports.getNote = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json(note);
  } catch (error) {
    next(error);
  }
};

exports.downloadNote = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });

    const filePath = path.join(UPLOAD_DIR, path.basename(note.fileName));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "The PDF file is no longer on the server" });
    }
    res.download(filePath, note.originalName || `${note.title}.pdf`);
  } catch (error) {
    next(error);
  }
};

exports.createNote = async (req, res, next) => {
  try {
    const fields = {
      title: clean(req.body.title),
      subject: clean(req.body.subject),
      description: clean(req.body.description),
      uploaderName: clean(req.body.uploaderName) || req.user.name,
    };

    const problem = validateFields(fields);
    if (problem) {
      if (req.file) removeFile(req.file.filename);
      return res.status(400).json({ message: problem });
    }
    if (!req.file) {
      return res.status(400).json({ message: "A PDF file is required" });
    }

    const note = await Note.create({
      ...fields,
      owner: req.user.id,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileSize: req.file.size,
    });
    res.status(201).json(note);
  } catch (error) {
    if (req.file) removeFile(req.file.filename);
    next(error);
  }
};

exports.updateNote = async (req, res, next) => {
  try {
    if (!checkId(req, res)) {
      if (req.file) removeFile(req.file.filename);
      return;
    }
    const note = await Note.findById(req.params.id);
    if (!note) {
      if (req.file) removeFile(req.file.filename);
      return res.status(404).json({ message: "Note not found" });
    }
    if (!canModify(note, req.user.id)) {
      if (req.file) removeFile(req.file.filename);
      return res.status(403).json({ message: "You can only edit your own notes" });
    }

    const fields = {
      title: req.body.title !== undefined ? clean(req.body.title) : note.title,
      subject: req.body.subject !== undefined ? clean(req.body.subject) : note.subject,
      description:
        req.body.description !== undefined ? clean(req.body.description) : note.description,
      uploaderName:
        req.body.uploaderName !== undefined ? clean(req.body.uploaderName) : note.uploaderName,
    };

    const problem = validateFields(fields);
    if (problem) {
      if (req.file) removeFile(req.file.filename);
      return res.status(400).json({ message: problem });
    }

    Object.assign(note, fields);
    if (!note.owner) note.owner = req.user.id; // claim an old note on first edit

    if (req.file) {
      removeFile(note.fileName);
      note.fileName = req.file.filename;
      note.originalName = req.file.originalname;
      note.fileSize = req.file.size;
    }

    await note.save();
    res.json(note);
  } catch (error) {
    if (req.file) removeFile(req.file.filename);
    next(error);
  }
};

exports.deleteNote = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });
    if (!canModify(note, req.user.id)) {
      return res.status(403).json({ message: "You can only delete your own notes" });
    }

    await note.deleteOne();
    removeFile(note.fileName);
    res.json({ message: "Note deleted" });
  } catch (error) {
    next(error);
  }
};
