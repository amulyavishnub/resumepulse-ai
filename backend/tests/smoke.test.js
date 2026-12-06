const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const tmpDbPath = path.join(os.tmpdir(), `resumepulse-test-${Date.now()}.db`);
process.env.DB_CLIENT = "sqlite";
process.env.DB_SQLITE_PATH = tmpDbPath;
process.env.PORT = "0";

const { analyzeResume } = require("../services/analyzer");
const { app } = require("../server");
const db = require("../db");

let server;
let baseUrl;

test.before(async () => {
    await db.initDb();
    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", () => {
            const addr = server.address();
            baseUrl = `http://127.0.0.1:${addr.port}`;
            resolve();
        });
    });
});

test.after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    for (const suffix of ["", "-wal", "-shm"]) {
        try {
            fs.unlinkSync(`${tmpDbPath}${suffix}`);
        } catch {
            // ignore cleanup errors
        }
    }
});

test("Analyzer distinguishes Java vs JavaScript and weights Required vs Preferred", () => {
    const resume = `Alex Kim
alex@example.com | +1 555-234-5678 | github.com/alexkim
SKILLS: JavaScript, ReactJS, Node.js, SQL, Git
EXPERIENCE:
- Engineered 8 REST API endpoints reducing latency by 40%.
- Responsible for writing documentation.
EDUCATION: B.S. Computer Science`;

    const jd = `Required:
JavaScript, React, Node.js, SQL, Git, Java
Preferred:
Docker, AWS`;

    const result = analyzeResume(resume, jd);
    assert.ok(result.matchingSkills.includes("JavaScript"));
    assert.ok(result.matchingSkills.includes("React"));
    assert.ok(result.missingRequired.includes("Java"), "Java should NOT falsely match JavaScript");
    assert.ok(result.missingPreferred.includes("Docker"));
    assert.ok(result.atsAudit.checks.hasEmail);
    assert.ok(result.atsAudit.impactDetails.quantifiedCount >= 1);
    assert.ok(result.atsAudit.impactDetails.weakLines.length >= 1);
    assert.ok(result.matchScore > 40 && result.matchScore < 100);
});

test("Full API lifecycle: health, file parse, resume vault, analyze, compare, applications, analytics", async () => {
    // 1. Health & HTML root
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, "ok");
    assert.equal(health.db.mode, "sqlite");

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes("ResumePulse"));

    // 2. Parse TXT upload
    const form = new FormData();
    form.append("file", new Blob(["Python, SQL, FastAPI\n- Built API serving 500 users."], { type: "text/plain" }), "sample.txt");
    const parseRes = await fetch(`${baseUrl}/api/parse-resume`, { method: "POST", body: form });
    assert.equal(parseRes.status, 200);
    const parsed = await parseRes.json();
    assert.equal(parsed.fileName, "sample.txt");
    assert.ok(parsed.text.includes("FastAPI"));

    // 3. Resume Vault CRUD
    const createResA = await fetch(`${baseUrl}/api/resumes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            title: "Backend v1",
            targetRole: "Backend Engineer",
            content: "test@mail.com | github.com/u\nSkills: Python, FastAPI, SQL, Docker, Git\n- Engineered backend services handling 10k requests/day.",
            isDefault: true
        })
    });
    assert.equal(createResA.status, 201);
    const resumeA = await createResA.json();

    const createResB = await fetch(`${baseUrl}/api/resumes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            title: "Frontend v1",
            targetRole: "Frontend Engineer",
            content: "Skills: HTML, CSS, React, JavaScript"
        })
    });
    assert.equal(createResB.status, 201);
    const resumeB = await createResB.json();

    // 4. Analyze
    const analyzeRes = await fetch(`${baseUrl}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            resume: resumeA.content,
            jobDescription: "Looking for Backend Engineer with Python, FastAPI, SQL, Docker, Kubernetes",
            jobTitle: "Backend Engineer",
            company: "TestCorp",
            resumeId: resumeA.id
        })
    });
    assert.equal(analyzeRes.status, 201);
    const analysis = await analyzeRes.json();
    assert.ok(analysis.id > 0);
    assert.ok(analysis.matchingSkills.includes("Python"));
    assert.ok(analysis.missingSkills.includes("Kubernetes"));

    // 5. Compare A vs B
    const cmpRes = await fetch(`${baseUrl}/api/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            resumeAText: resumeA.content,
            resumeBText: resumeB.content,
            resumeALabel: resumeA.title,
            resumeBLabel: resumeB.title,
            jobDescription: "Required: Python, FastAPI, SQL, Docker"
        })
    });
    assert.equal(cmpRes.status, 200);
    const cmp = await cmpRes.json();
    assert.equal(cmp.winner, "A");

    // 6. Application Tracker CRUD
    const appCreate = await fetch(`${baseUrl}/api/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            analysisId: analysis.id,
            resumeId: resumeA.id,
            company: "TestCorp",
            roleTitle: "Backend Engineer",
            status: "Applied",
            matchScore: analysis.matchScore,
            prepChecklist: [{ text: "Review Kubernetes basics", done: false }]
        })
    });
    assert.equal(appCreate.status, 201);
    const createdApp = await appCreate.json();

    const appUpdate = await fetch(`${baseUrl}/api/applications/${createdApp.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Interviewing" })
    });
    assert.equal(appUpdate.status, 200);
    const updatedApp = await appUpdate.json();
    assert.equal(updatedApp.status, "Interviewing");

    // 7. Analytics
    const analyticsRes = await fetch(`${baseUrl}/api/analytics`);
    assert.equal(analyticsRes.status, 200);
    const analytics = await analyticsRes.json();
    assert.equal(analytics.totals.analyses, 1);
    assert.equal(analytics.totals.applications, 1);
    assert.equal(analytics.statusCounts.Interviewing, 1);
    assert.equal(analytics.topMissingSkills[0].skill, "Kubernetes");

    // 8. Delete application
    const appDel = await fetch(`${baseUrl}/api/applications/${createdApp.id}`, { method: "DELETE" });
    assert.equal(appDel.status, 200);
});
