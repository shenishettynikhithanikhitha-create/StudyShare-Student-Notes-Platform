# StudyShare – Student Notes Sharing Platform

StudyShare is a full-stack MERN web application where students share study notes as PDF files. Anyone with an account can upload notes, and the community can search, filter and download them. Users can edit or delete only their own notes.

## Problem statement
Students often keep useful notes on their own devices and have no simple way to share them. StudyShare gives students one place to upload, find and download PDF notes by subject.

## Features and functionality
- **Register and log in** with name, email and password. Passwords are hashed with bcrypt and sessions use JWT.
- **Upload PDF notes** with title, subject, description and uploader name (PDF only, maximum 10 MB).
- **Browse notes** stored in MongoDB.
- **Search** by title, subject or description, and **filter by subject**.
- **Download** any note as a PDF.
- **Edit** note details or replace the PDF (owner only).
- **Delete** a note together with its PDF file (owner only).
- **Validation and error handling:** required fields, file type and size checks, clear error messages, and correct status codes (400, 401, 403, 404, 409).

### User workflow
1. A visitor opens the app and sees the **login / create account** page.
2. After logging in, they land on the dashboard with the notes library.
3. They search or filter, and download notes they need.
4. They upload their own notes with the share form.
5. They edit or delete their own notes from the note cards.
6. They log out.

## Technologies used
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, plain CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Tokens (jsonwebtoken), bcryptjs |
| File uploads | Multer |
| Tools | VS Code, Postman / curl, Code0 (CodeZero AI IDE) |

## Application architecture
```text
React (Vite)  ──HTTP/JSON──▶  Express API  ──Mongoose──▶  MongoDB Atlas
 localhost:5173               localhost:5000                notes, users
                                   │
                                   └── Multer ──▶ backend/uploads/ (PDF files)
```

```text
StudyShare-Student-Notes-Platform/
├── backend/
│   ├── config/db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js         # register, login
│   │   └── noteController.js         # list, stats, download, create, update, delete
│   ├── middleware/
│   │   ├── auth.js                   # verifies the JWT
│   │   └── upload.js                 # Multer: PDF only, 10 MB limit
│   ├── models/
│   │   ├── Note.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── noteRoutes.js
│   ├── uploads/                      # uploaded PDFs
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── App.jsx                   # notes list, search, upload, edit, delete
│   │   ├── AuthPage.jsx              # login / create account page
│   │   ├── api.js                    # API calls and token handling
│   │   ├── App.css, index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── screenshots/
```

**How a request flows:** the React form sends a `multipart/form-data` request with the JWT in the `Authorization` header. The `auth` middleware verifies the token, `upload` (Multer) validates and saves the PDF, and `noteController` validates the fields and saves the note in MongoDB with the user's id as the owner.

### API endpoints
| Method | Endpoint | Login | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Log in, returns a token |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/notes` | No | List notes (`search`, `subject` query parameters) |
| GET | `/api/notes/stats` | No | Total notes and subject list |
| GET | `/api/notes/:id` | No | One note |
| GET | `/api/notes/:id/download` | No | Download the PDF |
| POST | `/api/notes` | Yes | Upload a note (field `file`) |
| PUT | `/api/notes/:id` | Owner | Update a note |
| DELETE | `/api/notes/:id` | Owner | Delete a note |

## Setup and installation

**Requirements:** Node.js (LTS), Git and a MongoDB database (MongoDB Atlas or local).

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
```

### 1. Backend
```bash
cd backend
npm install
```
Copy `.env.example` to `.env` and fill in your values:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/studyshare
CLIENT_URL=http://localhost:5173
JWT_SECRET=any_long_random_text
```
For local MongoDB use `MONGO_URI=mongodb://127.0.0.1:27017/studyshare`. In MongoDB Atlas, allow your IP under **Network Access**. Never commit `.env`.

### 2. Frontend
```bash
cd frontend
npm install
```

## Running the application
Use two terminals.

**Terminal 1 – backend**
```bash
cd backend
npm run dev
```
Expected output: `MongoDB connected` and `Server running on http://localhost:5000`.

**Terminal 2 – frontend**
```bash
cd frontend
npm run dev
```
Open **http://localhost:5173**. The frontend is fixed to port 5173 because the backend's CORS setting allows only that address.

## Screenshots

| Login page | Create account |
|---|---|
| ![Login page](screenshots/login-page.png) | ![Create account](screenshots/create-account.png) |

| Dashboard | Explore notes |
|---|---|
| ![Dashboard](screenshots/dashboard.png) | ![Explore notes](screenshots/explore-notes.png) |

| Study notes library | Share notes |
|---|---|
| ![Explore study notes](screenshots/explore-study-notes.png) | ![Share notes](screenshots/share-notes.png) |

Demo link: _add your video or deployed link here_

## Testing and debugging

### Checks run on the API
These return the expected status without needing any data: register with missing fields, a bad email or a short password (400); login with missing fields (400); upload or delete without a token or with a bad token (401); invalid note id (400); non-PDF upload (400); PDF over 10 MB (400); missing title, subject or file (400); and rejected uploads leave no stray files in `uploads/`.

### Manual workflow tests
| # | Test | Expected | Result |
|---|---|---|---|
| 1 | Register a new account | Logged in, name shown | |
| 2 | Register with an existing email | "already exists" error | |
| 3 | Log in with a wrong password | "Invalid email or password" | |
| 4 | Upload a valid PDF | Note appears in the list | |
| 5 | Upload a non-PDF file | Rejected | |
| 6 | Upload with the title empty | Error, nothing saved | |
| 7 | Search and filter notes | Correct results | |
| 8 | Download a PDF | File downloads | |
| 9 | Edit own note | Changes saved | |
| 10 | Delete own note | Note and PDF removed | |
| 11 | Other users' notes | No edit or delete buttons | |
| 12 | Password in MongoDB | Stored as a bcrypt hash (`$2a$` or `$2b$`) | |

### Bugs found and fixed
| Bug | Cause | Fix |
|---|---|---|
| "MONGO_URI is missing" | No `.env` file | Created `backend/.env` from `.env.example` |
| "Could not connect to any servers" | IP not allowed in Atlas | Added the IP in Atlas Network Access |
| Cluster hostname did not resolve | Network DNS issue | Changed DNS to 8.8.8.8 / 8.8.4.4 |
| `EADDRINUSE` on port 5000 | Old backend still running | Stopped the old process |
| "Failed to fetch" in the browser | Vite ran on port 5174 while CORS allowed 5173 | Used one frontend and fixed the port with `strictPort` |

### Known limitations
- PDFs are stored on the local `uploads/` folder, so they are lost on hosts with temporary storage.
- Only PDF files up to 10 MB are supported.
- No pagination: all notes load at once.
- No password reset or email verification.
- Notes created before login existed have no owner, so any logged-in user can edit them.
- The JWT is kept in `localStorage`.
- No automated test suite; testing was done manually.

## AI development experience – Code0

I used the **Code0 (CodeZero AI IDE)** VS Code extension during development. _Write 3–5 sentences in your own words: which Code0 features you used (chat, agents), how it helped you understand the project, what it got right or wrong, and how you checked its output._

### Tasks where I used Code0

> Fill in only what you actually did with Code0. Add a screenshot of each interaction in `screenshots/code0/`.

| # | Task | Prompt I used | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|---|
| 1 | Understanding the application | "Explain the architecture of this project. Walk through what happens, file by file, when a user uploads a PDF note, from the React form in App.jsx to MongoDB." | [WRITE: what it explained, e.g. the files and the order of the flow] | [WRITE: which files you opened (App.jsx, api.js, noteRoutes.js, upload.js, noteController.js) and whether they matched] | [WRITE: what you learned, anything it got wrong] |
| 2 | Creating an API endpoint | "In backend/routes/noteRoutes.js and backend/controllers/noteController.js, add a GET /api/notes/mine endpoint that returns only the logged-in user's notes. Use the existing auth middleware and follow the existing code style." | [WRITE: what code it produced and where it put it] | [WRITE: how you tested it, e.g. curl with no token gives 401, with a token gives your notes] | [WRITE: worked, or what you had to fix] |
| 3 | Database integration | "Review backend/models/Note.js and User.js. Suggest MongoDB indexes for searching notes by title and subject, and explain why each one helps." | [WRITE: which indexes it suggested and why] | [WRITE: which ones you applied and what you saw in Atlas under Indexes] | [WRITE: what you kept or rejected, and why] |
| 4 | Debugging | "Use the Bug Hunter agent on the backend. Find bugs or missing error handling in noteController.js and upload.js." | [WRITE: the bugs or risks it reported] | [WRITE: which ones you reproduced yourself and which you could not] | [WRITE: what you fixed] |
| 5 | Testing | "Use the Test Writer agent to write API tests for /api/auth/register and /api/auth/login covering valid input, missing fields, a duplicate email and a wrong password." | [WRITE: which tests it wrote] | [WRITE: whether you ran them, and which passed or failed] | [WRITE: final result, and fixes you made] |

## Author
Built by **shenishetty nikhitha** as part of a full-stack development assignment.