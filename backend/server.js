const path = require("path");
const net = require("net");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");

dotenv.config({ path: path.join(__dirname, ".env") });

const db = require("./db");
const { analyzeResume } = require("./services/analyzer");
const { extractTextFromFile } = require("./services/fileParser");
const { tryEnhanceAnalysis } = require("./services/llmEnhancer");

const app = express();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
});

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Serve frontend directly so one command runs the entire app
const FRONTEND_DIR = path.resolve(__dirname, "..", "frontend");
app.use(express.static(FRONTEND_DIR));

function safeParseJson(value, fallback) {
    if (!value) return fallback;
    if (typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

function splitSkillString(str) {
    if (!str) return [];
    if (Array.isArray(str)) return str;
    return str
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
}

// ================= HEALTH =================

app.get("/api/health", async (req, res) => {
    try {
        await db.initDb();
        res.json({
            status: "ok",
            message: "AI-Based Resume Tracker API is running",
            db: db.getDbInfo(),
            aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)
        });
    } catch (err) {
        res.status(500).json({ status: "error", message: err.message });
    }
});

// ================= FILE PARSER =================

app.post("/api/parse-resume", upload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Please select a PDF, DOCX, TXT, or MD file." });
        }
        const text = await extractTextFromFile(req.file);
        const wordCount = text.split(/\s+/).filter(Boolean).length;
        res.json({
            fileName: req.file.originalname,
            wordCount,
            text
        });
    } catch (err) {
        res.status(400).json({ message: err.message || "Failed to parse resume file." });
    }
});

// ================= ANALYZE =================

app.post("/api/analyze", async (req, res) => {
    try {
        const {
            resume,
            jobDescription,
            jobTitle = "",
            company = "",
            resumeId = null,
            useAi = false,
            geminiApiKey = "",
            openaiApiKey = "",
            save = true
        } = req.body || {};

        if (!resume || !resume.trim() || !jobDescription || !jobDescription.trim()) {
            return res.status(400).json({
                message: "Both resume text and job description are required."
            });
        }

        const analysis = analyzeResume(resume, jobDescription);
        const resolvedTitle = (jobTitle || analysis.metadata.inferredTitle || "Target Role").trim();
        const resolvedCompany = (company || analysis.metadata.inferredCompany || "").trim();

        let aiNote = null;
        if (useAi) {
            const llmResult = await tryEnhanceAnalysis(resume, jobDescription, analysis, {
                geminiApiKey,
                openaiApiKey
            });
            if (llmResult.enhanced) {
                analysis.aiInsights = llmResult.enhanced;
                analysis.aiProvider = llmResult.provider;
            } else if (llmResult.note) {
                aiNote = llmResult.note;
            }
        }

        let insertId = null;
        if (save !== false) {
            const fullPayload = JSON.stringify({
                matchGrade: analysis.matchGrade,
                breakdown: analysis.breakdown,
                missingRequired: analysis.missingRequired,
                missingPreferred: analysis.missingPreferred,
                missingDomainKeywords: analysis.missingDomainKeywords,
                categoryBreakdown: analysis.categoryBreakdown,
                atsAudit: analysis.atsAudit,
                actionPlan: analysis.actionPlan,
                aiInsights: analysis.aiInsights || null
            });

            const result = await db.run(
                `INSERT INTO analyses (
                    resume_id, job_title, company, resume, job_description,
                    match_score, skill_score, similarity_score, ats_score, impact_score,
                    matching_skills, missing_skills, bonus_skills, suggestions,
                    analysis_json, ai_provider
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    resumeId ? Number(resumeId) : null,
                    resolvedTitle,
                    resolvedCompany,
                    resume.trim(),
                    jobDescription.trim(),
                    analysis.matchScore,
                    analysis.breakdown.skillScore,
                    analysis.breakdown.similarityScore,
                    analysis.breakdown.atsScore,
                    analysis.breakdown.impactScore,
                    analysis.matchingSkills.join(", "),
                    analysis.missingSkills.join(", "),
                    analysis.bonusSkills.join(", "),
                    analysis.suggestions,
                    fullPayload,
                    analysis.aiProvider
                ]
            );
            insertId = result.insertId;
        }

        res.status(201).json({
            id: insertId,
            jobTitle: resolvedTitle,
            company: resolvedCompany,
            aiNote,
            ...analysis
        });
    } catch (err) {
        console.error("Analyze error:", err);
        res.status(500).json({ message: "Failed to analyze resume." });
    }
});

// ================= A/B COMPARE RESUMES =================

app.post("/api/compare", async (req, res) => {
    try {
        const { resumeAText, resumeBText, resumeALabel = "Resume A", resumeBLabel = "Resume B", jobDescription } = req.body || {};

        if (!resumeAText?.trim() || !resumeBText?.trim() || !jobDescription?.trim()) {
            return res.status(400).json({ message: "Both resume texts and the job description are required." });
        }

        const resultA = analyzeResume(resumeAText, jobDescription);
        const resultB = analyzeResume(resumeBText, jobDescription);

        let winner = "tie";
        if (resultA.matchScore > resultB.matchScore) winner = "A";
        else if (resultB.matchScore > resultA.matchScore) winner = "B";

        res.json({
            winner,
            scoreDelta: resultA.matchScore - resultB.matchScore,
            A: { label: resumeALabel, ...resultA },
            B: { label: resumeBLabel, ...resultB }
        });
    } catch (err) {
        console.error("Compare error:", err);
        res.status(500).json({ message: "Failed to compare resumes." });
    }
});

// ================= ANALYSIS HISTORY =================

app.get("/api/analyses", async (req, res) => {
    try {
        const rows = await db.all(
            `SELECT id, resume_id, job_title, company, match_score, skill_score,
                    similarity_score, ats_score, impact_score, matching_skills,
                    missing_skills, bonus_skills, suggestions, ai_provider, created_at
             FROM analyses
             ORDER BY id DESC
             LIMIT 50`
        );

        const formatted = rows.map((row) => ({
            ...row,
            matchingSkills: splitSkillString(row.matching_skills),
            missingSkills: splitSkillString(row.missing_skills),
            bonusSkills: splitSkillString(row.bonus_skills)
        }));

        res.json(formatted);
    } catch (err) {
        console.error("Fetch analyses error:", err);
        res.status(500).json({ message: "Failed to load analysis history." });
    }
});

app.get("/api/analyses/:id", async (req, res) => {
    try {
        const row = await db.get("SELECT * FROM analyses WHERE id = ?", [Number(req.params.id)]);
        if (!row) return res.status(404).json({ message: "Analysis not found." });

        const extra = safeParseJson(row.analysis_json, {});
        res.json({
            ...row,
            matchingSkills: splitSkillString(row.matching_skills),
            missingSkills: splitSkillString(row.missing_skills),
            bonusSkills: splitSkillString(row.bonus_skills),
            ...extra
        });
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch analysis." });
    }
});

app.delete("/api/analyses/:id", async (req, res) => {
    try {
        const result = await db.run("DELETE FROM analyses WHERE id = ?", [Number(req.params.id)]);
        if (result.changes === 0) return res.status(404).json({ message: "Analysis not found." });
        res.json({ message: "Analysis deleted." });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete analysis." });
    }
});

// ================= RESUME VAULT =================

app.get("/api/resumes", async (req, res) => {
    try {
        const rows = await db.all(
            "SELECT id, title, target_role, content, file_name, is_default, created_at, updated_at FROM resumes ORDER BY is_default DESC, id DESC"
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch saved resumes." });
    }
});

app.post("/api/resumes", async (req, res) => {
    try {
        const { title, targetRole = "", content, fileName = "", isDefault = false } = req.body || {};
        if (!title?.trim() || !content?.trim()) {
            return res.status(400).json({ message: "Resume title and content are required." });
        }

        if (isDefault) {
            await db.run("UPDATE resumes SET is_default = 0");
        }

        const result = await db.run(
            `INSERT INTO resumes (title, target_role, content, file_name, is_default)
             VALUES (?, ?, ?, ?, ?)`,
            [title.trim(), targetRole.trim(), content.trim(), fileName.trim(), isDefault ? 1 : 0]
        );

        const created = await db.get("SELECT * FROM resumes WHERE id = ?", [result.insertId]);
        res.status(201).json(created);
    } catch (err) {
        console.error("Create resume error:", err);
        res.status(500).json({ message: "Failed to save resume version." });
    }
});

app.put("/api/resumes/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await db.get("SELECT * FROM resumes WHERE id = ?", [id]);
        if (!existing) return res.status(404).json({ message: "Resume not found." });

        const {
            title = existing.title,
            targetRole = existing.target_role,
            content = existing.content,
            fileName = existing.file_name,
            isDefault = Boolean(existing.is_default)
        } = req.body || {};

        if (isDefault) {
            await db.run("UPDATE resumes SET is_default = 0");
        }

        await db.run(
            `UPDATE resumes
             SET title = ?, target_role = ?, content = ?, file_name = ?, is_default = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [title.trim(), targetRole.trim(), content.trim(), fileName.trim(), isDefault ? 1 : 0, id]
        );

        const updated = await db.get("SELECT * FROM resumes WHERE id = ?", [id]);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ message: "Failed to update resume." });
    }
});

app.delete("/api/resumes/:id", async (req, res) => {
    try {
        const result = await db.run("DELETE FROM resumes WHERE id = ?", [Number(req.params.id)]);
        if (result.changes === 0) return res.status(404).json({ message: "Resume not found." });
        res.json({ message: "Resume deleted." });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete resume." });
    }
});

// ================= APPLICATION TRACKER =================

const VALID_STATUSES = new Set(["Saved", "Tailoring", "Applied", "Interviewing", "Offer", "Rejected"]);

app.get("/api/applications", async (req, res) => {
    try {
        const { status, q } = req.query;
        const clauses = [];
        const params = [];

        if (status && status !== "All") {
            clauses.push("a.status = ?");
            params.push(status);
        }
        if (q && q.trim()) {
            clauses.push("(LOWER(a.company) LIKE ? OR LOWER(a.role_title) LIKE ? OR LOWER(a.location) LIKE ?)");
            const term = `%${q.trim().toLowerCase()}%`;
            params.push(term, term, term);
        }

        const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

        const rows = await db.all(
            `SELECT a.*, r.title AS resume_title
             FROM applications a
             LEFT JOIN resumes r ON a.resume_id = r.id
             ${whereSql}
             ORDER BY a.id DESC`,
            params
        );

        const formatted = rows.map((row) => ({
            ...row,
            prepChecklist: safeParseJson(row.prep_checklist, [])
        }));

        res.json(formatted);
    } catch (err) {
        console.error("Fetch applications error:", err);
        res.status(500).json({ message: "Failed to load applications." });
    }
});

app.post("/api/applications", async (req, res) => {
    try {
        const {
            analysisId = null,
            resumeId = null,
            company,
            roleTitle,
            jobUrl = "",
            location = "",
            salaryRange = "",
            status = "Saved",
            matchScore = 0,
            appliedDate = null,
            followUpDate = null,
            notes = "",
            prepChecklist = []
        } = req.body || {};

        if (!company?.trim() || !roleTitle?.trim()) {
            return res.status(400).json({ message: "Company and role title are required." });
        }

        const safeStatus = VALID_STATUSES.has(status) ? status : "Saved";

        const result = await db.run(
            `INSERT INTO applications (
                analysis_id, resume_id, company, role_title, job_url, location,
                salary_range, status, match_score, applied_date, follow_up_date,
                notes, prep_checklist
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                analysisId ? Number(analysisId) : null,
                resumeId ? Number(resumeId) : null,
                company.trim(),
                roleTitle.trim(),
                jobUrl.trim(),
                location.trim(),
                salaryRange.trim(),
                safeStatus,
                Number(matchScore) || 0,
                appliedDate || null,
                followUpDate || null,
                notes.trim(),
                JSON.stringify(Array.isArray(prepChecklist) ? prepChecklist : [])
            ]
        );

        const created = await db.get("SELECT * FROM applications WHERE id = ?", [result.insertId]);
        res.status(201).json({
            ...created,
            prepChecklist: safeParseJson(created.prep_checklist, [])
        });
    } catch (err) {
        console.error("Create application error:", err);
        res.status(500).json({ message: "Failed to create tracked application." });
    }
});

app.put("/api/applications/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await db.get("SELECT * FROM applications WHERE id = ?", [id]);
        if (!existing) return res.status(404).json({ message: "Application not found." });

        const {
            company = existing.company,
            roleTitle = existing.role_title,
            jobUrl = existing.job_url,
            location = existing.location,
            salaryRange = existing.salary_range,
            status = existing.status,
            matchScore = existing.match_score,
            appliedDate = existing.applied_date,
            followUpDate = existing.follow_up_date,
            notes = existing.notes,
            resumeId = existing.resume_id,
            prepChecklist = safeParseJson(existing.prep_checklist, [])
        } = req.body || {};

        const safeStatus = VALID_STATUSES.has(status) ? status : existing.status;

        await db.run(
            `UPDATE applications
             SET company = ?, role_title = ?, job_url = ?, location = ?, salary_range = ?,
                 status = ?, match_score = ?, applied_date = ?, follow_up_date = ?,
                 notes = ?, resume_id = ?, prep_checklist = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [
                company.trim(),
                roleTitle.trim(),
                (jobUrl || "").trim(),
                (location || "").trim(),
                (salaryRange || "").trim(),
                safeStatus,
                Number(matchScore) || 0,
                appliedDate || null,
                followUpDate || null,
                (notes || "").trim(),
                resumeId ? Number(resumeId) : null,
                JSON.stringify(Array.isArray(prepChecklist) ? prepChecklist : []),
                id
            ]
        );

        const updated = await db.get(
            `SELECT a.*, r.title AS resume_title
             FROM applications a
             LEFT JOIN resumes r ON a.resume_id = r.id
             WHERE a.id = ?`,
            [id]
        );

        res.json({
            ...updated,
            prepChecklist: safeParseJson(updated.prep_checklist, [])
        });
    } catch (err) {
        console.error("Update application error:", err);
        res.status(500).json({ message: "Failed to update application." });
    }
});

app.delete("/api/applications/:id", async (req, res) => {
    try {
        const result = await db.run("DELETE FROM applications WHERE id = ?", [Number(req.params.id)]);
        if (result.changes === 0) return res.status(404).json({ message: "Application not found." });
        res.json({ message: "Application deleted." });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete application." });
    }
});

// ================= ANALYTICS & SKILL GAP RADAR =================

app.get("/api/analytics", async (req, res) => {
    try {
        const analyses = await db.all(
            "SELECT id, job_title, company, match_score, matching_skills, missing_skills, created_at FROM analyses ORDER BY id DESC"
        );
        const applications = await db.all(
            "SELECT id, status, match_score, applied_date, follow_up_date, company, role_title FROM applications"
        );
        const resumes = await db.all("SELECT id, title FROM resumes");

        const missingCounts = new Map();
        const matchingCounts = new Map();
        let totalScore = 0;

        for (const a of analyses) {
            totalScore += Number(a.match_score) || 0;
            for (const s of splitSkillString(a.missing_skills)) {
                missingCounts.set(s, (missingCounts.get(s) || 0) + 1);
            }
            for (const s of splitSkillString(a.matching_skills)) {
                matchingCounts.set(s, (matchingCounts.get(s) || 0) + 1);
            }
        }

        const statusCounts = {
            Saved: 0,
            Tailoring: 0,
            Applied: 0,
            Interviewing: 0,
            Offer: 0,
            Rejected: 0
        };
        const statusScoreSums = {};
        const statusScoreCounts = {};

        for (const appRow of applications) {
            if (Object.hasOwn(statusCounts, appRow.status)) {
                statusCounts[appRow.status] += 1;
            }
            if (appRow.match_score > 0) {
                statusScoreSums[appRow.status] = (statusScoreSums[appRow.status] || 0) + appRow.match_score;
                statusScoreCounts[appRow.status] = (statusScoreCounts[appRow.status] || 0) + 1;
            }
        }

        const avgScoreByStatus = {};
        for (const st of Object.keys(statusCounts)) {
            avgScoreByStatus[st] = statusScoreCounts[st]
                ? Math.round(statusScoreSums[st] / statusScoreCounts[st])
                : 0;
        }

        const topMissingSkills = Array.from(missingCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([skill, count]) => ({ skill, count }));

        const topMatchedSkills = Array.from(matchingCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([skill, count]) => ({ skill, count }));

        const scoreTrend = analyses
            .slice(0, 10)
            .reverse()
            .map((a) => ({
                id: a.id,
                label: a.company ? `${a.company}` : (a.job_title || `#${a.id}`),
                score: a.match_score
            }));

        const interviewOrOffer = statusCounts.Interviewing + statusCounts.Offer;
        const activePipeline = applications.length - statusCounts.Rejected;
        const responseRate = applications.length > 0
            ? Math.round((interviewOrOffer / Math.max(1, applications.length - statusCounts.Saved - statusCounts.Tailoring)) * 100)
            : 0;

        res.json({
            totals: {
                resumes: resumes.length,
                analyses: analyses.length,
                applications: applications.length,
                activePipeline,
                avgMatchScore: analyses.length > 0 ? Math.round(totalScore / analyses.length) : 0,
                responseRate: Number.isFinite(responseRate) ? Math.min(100, responseRate) : 0
            },
            statusCounts,
            avgScoreByStatus,
            topMissingSkills,
            topMatchedSkills,
            scoreTrend
        });
    } catch (err) {
        console.error("Analytics error:", err);
        res.status(500).json({ message: "Failed to load analytics." });
    }
});

// ================= OPTIONAL DEMO SEEDER =================

app.post("/api/seed-demo", async (req, res) => {
    try {
        const existingApps = await db.all("SELECT id FROM applications LIMIT 1");
        const existingResumes = await db.all("SELECT id FROM resumes LIMIT 1");
        if (existingApps.length > 0 && existingResumes.length > 0) {
            return res.json({ message: "Workspace already has saved items.", seeded: false });
        }

        const fullStackResume = `Amulya Vishnubhotla
amulya.dev@email.com | +91 98765 43210 | github.com/amulya-v | linkedin.com/in/amulya-v

SUMMARY
Information Science Engineering student focused on full-stack web applications, REST APIs, and applied AI tooling.

SKILLS
Languages: Java, Python, JavaScript, TypeScript, SQL, HTML, CSS
Frameworks & Backend: React, Node.js, Express.js, Tailwind CSS, REST API
Databases & Tools: MySQL, SQLite, MongoDB, Git, GitHub, Postman, Agile

EXPERIENCE & PROJECTS
AI-Based Resume Tracker | Node.js, Express, JavaScript, SQLite
- Engineered an automated ATS resume analyzer computing TF-IDF similarity and skill gap weights across 75+ tech skills.
- Reduced manual resume screening time by 65% by introducing instant PDF/DOCX parsing and actionable bullet audits.

Campus Event Hub | React, Express.js, MySQL
- Built a role-based event registration platform serving 850+ students with JWT authentication and automated reminders.
- Optimized SQL indexing on event queries, cutting average API response time from 420ms to 110ms.

EDUCATION
B.E. in Information Science and Engineering | CGPA: 8.9/10`;

        const mlResume = `Amulya Vishnubhotla
amulya.dev@email.com | github.com/amulya-v | linkedin.com/in/amulya-v

SUMMARY
Engineering undergraduate specializing in Python, NLP pipelines, Machine Learning, and backend APIs.

SKILLS
Python, SQL, JavaScript, Machine Learning, NLP, Pandas / NumPy, Scikit-Learn, FastAPI, REST API, Git, GitHub, Docker

PROJECTS
Semantic Resume Matcher | Python, NLP, Scikit-Learn, FastAPI
- Designed a cosine-similarity and skill extraction pipeline achieving 88% alignment with recruiter shortlists across 120 test pairs.
- Containerized inference endpoints with Docker, handling 200+ concurrent requests during campus demo week.

Customer Churn Predictor | Python, Pandas, Machine Learning
- Trained and evaluated gradient-boosted classification models on 15,000 customer records, improving F1-score by 14%.`;

        const res1 = await db.run(
            "INSERT INTO resumes (title, target_role, content, file_name, is_default) VALUES (?, ?, ?, ?, ?)",
            ["Full-Stack SWE v2", "Software Engineer Intern", fullStackResume, "Amulya_FullStack_v2.pdf", 1]
        );
        const res2 = await db.run(
            "INSERT INTO resumes (title, target_role, content, file_name, is_default) VALUES (?, ?, ?, ?, ?)",
            ["AI & ML Focus v1", "ML / Data Intern", mlResume, "Amulya_ML_v1.pdf", 0]
        );

        const jd1 = `Software Developer Intern - Cloud Platform
At NimbusStack (Bengaluru / Hybrid)
Required Skills:
JavaScript, TypeScript, React, Node.js, Express.js, SQL, MySQL, REST API, Git, Docker, Unit Testing
Preferred:
AWS, CI/CD, Redis, System Design`;

        const jd2 = `Junior Machine Learning & Backend Intern
At PulseAI Labs (Remote)
Required Skills:
Python, Machine Learning, NLP, FastAPI, SQL, Docker, Git, Data Structures, Algorithms
Preferred:
LLM, Kubernetes, AWS`;

        const a1 = analyzeResume(fullStackResume, jd1);
        const a2 = analyzeResume(mlResume, jd2);

        const insA1 = await db.run(
            `INSERT INTO analyses (resume_id, job_title, company, resume, job_description, match_score, skill_score, similarity_score, ats_score, impact_score, matching_skills, missing_skills, bonus_skills, suggestions, analysis_json, ai_provider)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                res1.insertId, "Software Developer Intern", "NimbusStack", fullStackResume, jd1,
                a1.matchScore, a1.breakdown.skillScore, a1.breakdown.similarityScore, a1.breakdown.atsScore, a1.breakdown.impactScore,
                a1.matchingSkills.join(", "), a1.missingSkills.join(", "), a1.bonusSkills.join(", "), a1.suggestions,
                JSON.stringify({ breakdown: a1.breakdown, actionPlan: a1.actionPlan, atsAudit: a1.atsAudit }),
                "local-nlp"
            ]
        );

        const insA2 = await db.run(
            `INSERT INTO analyses (resume_id, job_title, company, resume, job_description, match_score, skill_score, similarity_score, ats_score, impact_score, matching_skills, missing_skills, bonus_skills, suggestions, analysis_json, ai_provider)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                res2.insertId, "Junior ML & Backend Intern", "PulseAI Labs", mlResume, jd2,
                a2.matchScore, a2.breakdown.skillScore, a2.breakdown.similarityScore, a2.breakdown.atsScore, a2.breakdown.impactScore,
                a2.matchingSkills.join(", "), a2.missingSkills.join(", "), a2.bonusSkills.join(", "), a2.suggestions,
                JSON.stringify({ breakdown: a2.breakdown, actionPlan: a2.actionPlan, atsAudit: a2.atsAudit }),
                "local-nlp"
            ]
        );

        const apps = [
            {
                analysisId: insA1.insertId,
                resumeId: res1.insertId,
                company: "NimbusStack",
                roleTitle: "Software Developer Intern",
                location: "Bengaluru (Hybrid)",
                salaryRange: "₹35k / mo",
                status: "Interviewing",
                matchScore: a1.matchScore,
                appliedDate: "2026-12-01",
                followUpDate: "2026-12-10",
                notes: "Technical round scheduled. Review REST API caching and Docker basics.",
                checklist: [
                    { text: "Tailor resume bullets for Node.js & SQL", done: true },
                    { text: "Review Docker & unit testing concepts", done: false }
                ]
            },
            {
                analysisId: insA2.insertId,
                resumeId: res2.insertId,
                company: "PulseAI Labs",
                roleTitle: "Junior ML & Backend Intern",
                location: "Remote",
                salaryRange: "₹40k / mo",
                status: "Applied",
                matchScore: a2.matchScore,
                appliedDate: "2026-12-03",
                followUpDate: "2026-12-12",
                notes: "Submitted ML Focus v1 resume with GitHub link.",
                checklist: [
                    { text: "Send follow-up note to hiring manager", done: false }
                ]
            },
            {
                analysisId: null,
                resumeId: res1.insertId,
                company: "FinGrid Systems",
                roleTitle: "Full Stack Engineer Intern",
                location: "Hyderabad",
                salaryRange: "₹30k / mo",
                status: "Tailoring",
                matchScore: 71,
                appliedDate: null,
                followUpDate: "2026-12-08",
                notes: "Need to highlight TypeScript + PostgreSQL project before applying.",
                checklist: [
                    { text: "Add TypeScript project metrics", done: false }
                ]
            },
            {
                analysisId: null,
                resumeId: res1.insertId,
                company: "Vertex Commerce",
                roleTitle: "Frontend Engineering Intern",
                location: "Remote",
                salaryRange: "₹28k / mo",
                status: "Saved",
                matchScore: 76,
                appliedDate: null,
                followUpDate: null,
                notes: "Found via career portal; strong React/CSS overlap.",
                checklist: []
            }
        ];

        for (const item of apps) {
            await db.run(
                `INSERT INTO applications (analysis_id, resume_id, company, role_title, location, salary_range, status, match_score, applied_date, follow_up_date, notes, prep_checklist)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    item.analysisId, item.resumeId, item.company, item.roleTitle,
                    item.location, item.salaryRange, item.status, item.matchScore,
                    item.appliedDate, item.followUpDate, item.notes, JSON.stringify(item.checklist)
                ]
            );
        }

        res.status(201).json({ message: "Demo workspace populated!", seeded: true });
    } catch (err) {
        console.error("Seed demo error:", err);
        res.status(500).json({ message: "Failed to load demo data." });
    }
});

// Fallback to index.html for root
app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

const DEFAULT_PORT = Number(process.env.PORT) || 5000;

function isPortInUse(port) {
    const checkHost = (host) => new Promise((resolve) => {
        const socket = net.createConnection({ port, host });
        socket.setTimeout(250);
        socket.once("connect", () => {
            socket.destroy();
            resolve(true);
        });
        socket.once("timeout", () => {
            socket.destroy();
            resolve(false);
        });
        socket.once("error", () => {
            socket.destroy();
            resolve(false);
        });
    });
    return Promise.all([checkHost("127.0.0.1"), checkHost("::1")]).then(([v4, v6]) => v4 || v6);
}

async function listenOnAvailablePort(startPort, maxAttempts = 10) {
    let port = startPort;
    for (let i = 0; i < maxAttempts; i++) {
        // eslint-disable-next-line no-await-in-loop
        const busy = await isPortInUse(port);
        if (!busy) break;
        console.warn(`⚠️ Port ${port} is busy, trying port ${port + 1}...`);
        port += 1;
    }

    return new Promise((resolve, reject) => {
        const server = app.listen(port, () => {
            const url = `http://localhost:${port}`;
            console.log(`🚀 AI-Based Resume Tracker running at ${url}`);
            if (process.argv.includes("--open")) {
                const { exec } = require("child_process");
                const cmd = process.platform === "win32"
                    ? `start "" "${url}"`
                    : process.platform === "darwin"
                        ? `open "${url}"`
                        : `xdg-open "${url}"`;
                exec(cmd);
            }
            resolve(server);
        });
        server.on("error", reject);
    });
}

async function startServer() {
    await db.initDb();
    return listenOnAvailablePort(DEFAULT_PORT);
}

if (require.main === module) {
    startServer().catch((err) => {
        console.error("Failed to start server:", err);
        process.exit(1);
    });
}

module.exports = { app, startServer };
