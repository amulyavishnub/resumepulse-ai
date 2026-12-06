# ResumePulse AI — AI-Based Resume & Application Tracker

A full-stack **ATS Resume Intelligence & Career Pipeline Tracker** built with **HTML, CSS, Vanilla JavaScript, Node.js, Express, SQLite (zero-config default) / MySQL, and NLP**.

## Key Features

1. **Multi-Factor ATS & NLP Analysis Engine (`Analyzer Lab`)**
   - **PDF, DOCX, TXT, and MD Upload** (with drag-and-drop) plus 1-click sample presets.
   - **Canonical Skill Taxonomy & Alias Matching** across 75+ technical & workflow skills with Required vs. Preferred weighting (`React`/`ReactJS`, `Postgres`/`PostgreSQL`, `K8s`/`Kubernetes`, etc.).
   - **TF-IDF Bigram Context Similarity** and missing domain keyword extraction.
   - **ATS Structure & Bullet Impact Audit** detecting contact info, sections, word count balance, strong action verbs, passive phrasing, and quantified metrics.
   - **Prioritized Tailoring Action Plan (`P0` / `P1` / `P2`)** + Exportable Markdown Report (`.md`).
   - **Optional Deep AI Rewrite**: Works 100% offline out-of-the-box; optionally connect a Gemini or OpenAI API key in `.env` or **AI Settings** for generative bullet rewrites and mock interview questions.

2. **Interactive Job Application Pipeline (`Application Tracker`)**
   - **Drag-and-Drop Kanban Board + Table View** across `Saved`, `Tailoring`, `Applied`, `Interviewing`, `Offer`, and `Rejected`.
   - Link each application to the exact **Resume Version** used, track follow-up dates, notes, and an interactive **Prep Checklist**, or export to **CSV**.

3. **Resume Vault & A/B Comparator**
   - Save multiple tailored resume versions (e.g., *Full-Stack v2*, *ML Focus v1*).
   - Benchmark **Version A vs. Version B** side-by-side against any job description to see which scores higher and why.

4. **Skill Gap Radar & Analytics**
   - Identify recurring missing skills across all target jobs, inspect your score trend over time, and review past analyses.

---

## Quick Start (Easy Run)

### Option 1: Double-Click on Windows
Double-click **`start.bat`** in the project folder. It automatically installs dependencies (if needed), launches the server, and opens `http://localhost:5000` in your browser.

### Option 2: One Command from Terminal
```bash
npm start
```
Then open **http://localhost:5000** in your browser.

> **Zero Database Setup Required:** By default (`DB_CLIENT=sqlite`), the server automatically creates and manages `database/tracker.db` using Node.js's built-in `node:sqlite` module.

---

## Optional Configuration

### Using MySQL Instead of SQLite
1. Start your MySQL server and run `database/schema.sql` (or let the app auto-create tables).
2. Edit `backend/.env`:
   ```env
   DB_CLIENT=mysql
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=resume_analyzer
   ```

### Enabling Optional Generative AI Reviews
Add either key in `backend/.env` (or enter it in the **AI Settings** button in the top bar):
```env
GEMINI_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here
```

## Running Tests
```bash
npm test
```

## Project Structure
```text
├── start.bat                   # 1-click Windows launcher
├── package.json                # Root start & test scripts
├── database/
│   └── schema.sql              # MySQL-compatible schema
├── backend/
│   ├── server.js               # Express API + static frontend host
│   ├── db.js                   # Unified SQLite (default) & MySQL adapter
│   ├── services/
│   │   ├── analyzer.js         # NLP, TF-IDF, ATS & Impact scoring engine
│   │   ├── fileParser.js       # PDF, DOCX, TXT text extraction
│   │   └── llmEnhancer.js      # Optional Gemini / OpenAI review enhancer
│   └── tests/
│       └── smoke.test.js       # Automated unit & API integration tests
└── frontend/
    ├── index.html
    ├── style.css
    └── script.js
```

On Render: https://resumepulse-ai.onrender.com/
