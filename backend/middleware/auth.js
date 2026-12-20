const jwt = require("jsonwebtoken");

// Put this before any route that needs a logged-in user
module.exports = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Please log in to continue" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, name: decoded.name };
    next();
  } catch (error) {
    res.status(401).json({ message: "Session expired. Please log in again" });
  }
};
