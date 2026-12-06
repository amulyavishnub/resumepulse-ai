const LIVE_DEV_PORTS = new Set(["5500", "5501", "3000", "5173", "8080"]);
const API_BASE = window.location.protocol === "file:"
    ? "http://localhost:5000"
    : (LIVE_DEV_PORTS.has(window.location.port) ? "http://localhost:5000" : "");

const STATUS_COLUMNS = ["Saved", "Tailoring", "Applied", "Interviewing", "Offer", "Rejected"];

const SAMPLE_PRESETS = {
    fullstack: {
        jobTitle: "Full-Stack Software Engineer Intern",
        company: "NimbusStack",
        resume: `Amulya Vishnubhotla
amulya.dev@email.com | +91 98765 43210 | github.com/amulya-v | linkedin.com/in/amulya-v

SUMMARY
Information Science Engineering student building scalable full-stack web applications and REST APIs.

SKILLS
Java, Python, JavaScript, HTML, CSS, React, Node.js, Express.js, MySQL, SQLite, Git, GitHub, REST API

PROJECTS
Smart Resume Tracker | Node.js, Express.js, JavaScript, MySQL
- Built a full-stack resume analysis platform evaluating skill alignment and ATS structure across 70+ technical skills.
- Automated PDF and DOCX parsing, reducing manual screening preparation time by 60%.

Campus Event Portal | React, Node.js, MySQL
- Developed student registration workflows supporting 650+ active users with role-based access control.
- Worked on database query tuning to improve page load speed.

EDUCATION
B.E. in Information Science and Engineering | CGPA: 8.8/10`,
        jd: `Full-Stack Software Engineer Intern
At NimbusStack (Bengaluru / Hybrid)

We are looking for a motivated Software Engineer Intern to build customer-facing web dashboards and backend APIs.

Required Skills:
- JavaScript, TypeScript, HTML, CSS, React
- Node.js, Express.js, REST API
- SQL, MySQL or PostgreSQL
- Git, GitHub, Unit Testing

Preferred / Nice to Have:
- Docker, AWS, CI/CD, Redis, System Design

Responsibilities:
- Design responsive UI components and scalable backend microservices.
- Write clean unit tests and collaborate in agile sprints.`
    },
    ml: {
        jobTitle: "AI / ML Engineering Intern",
        company: "PulseAI Labs",
        resume: `Amulya Vishnubhotla
amulya.dev@email.com | github.com/amulya-v | linkedin.com/in/amulya-v

SUMMARY
Engineering student with hands-on projects in Python, NLP, Machine Learning, and backend inference APIs.

SKILLS
Python, SQL, JavaScript, Machine Learning, NLP, Pandas / NumPy, Scikit-Learn, REST API, Git, GitHub

PROJECTS
Semantic Job Matcher | Python, Scikit-Learn, NLP
- Engineered a TF-IDF and cosine-similarity matching engine scoring 150+ resume-JD pairs with 86% shortlist agreement.
- Implemented automated text normalization pipelines for technical skill extraction.

Retail Demand Forecaster | Python, Pandas, Matplotlib
- Trained regression models on 24 months of sales data, lowering forecast error by 18%.

EDUCATION
B.E. in Information Science and Engineering`,
        jd: `AI / ML Engineering Intern
At PulseAI Labs (Remote)

Required Qualifications:
- Strong proficiency in Python, SQL, and Data Structures
- Experience with Machine Learning, NLP, and Pandas / NumPy
- Experience building REST APIs with FastAPI or Flask
- Version control with Git

Preferred Qualifications:
- Deep Learning (PyTorch or TensorFlow), LLM / Prompt Engineering, Docker, AWS`
    },
    cloud: {
        jobTitle: "Cloud & Backend Developer",
        company: "Veritas Cloud",
        resume: `Amulya Vishnubhotla
amulya.dev@email.com | +91 98765 43210 | github.com/amulya-v

SUMMARY
Backend-focused developer experienced in Node.js, Java, SQL databases, and Linux environments.

SKILLS
Java, Python, JavaScript, Node.js, Express.js, SQL, MySQL, PostgreSQL, Linux, Git, GitHub, REST API

EXPERIENCE
Backend Intern | FinEdge Tech
- Developed 12 REST API endpoints in Node.js and Express.js handling 4,000+ daily requests.
- Integrated JWT authentication and PostgreSQL indexing, cutting P95 query latency by 35%.
- Responsible for writing deployment notes and assisting with bug triage.`,
        jd: `Cloud & Backend Developer
At Veritas Cloud

Required Skills:
- Node.js or Go, TypeScript, REST API, Microservices
- PostgreSQL, Redis, Docker, Linux
- AWS, CI/CD, Unit & Integration Testing, System Design

Preferred:
- Kubernetes, Terraform, Nginx`
    }
};

const state = {
    resumes: [],
    applications: [],
    analyses: [],
    currentAnalysis: null,
    currentChecklist: [],
    trackerView: "kanban",
    lastUploadedFileName: ""
};

// ================= UTILITIES =================

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.remove();
    }, 3600);
}

async function apiFetch(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, options);
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        const msg = typeof data === "object" && data.message ? data.message : "Request failed";
        throw new Error(msg);
    }
    return data;
}

function countWords(text) {
    const trimmed = (text || "").trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
}

function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

// ================= THEME & NAV =================

function initTheme() {
    const saved = localStorage.getItem("resumepulse_theme") || "light";
    if (saved === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
    }
    document.getElementById("themeToggleBtn").addEventListener("click", () => {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        const next = isDark ? "light" : "dark";
        if (next === "dark") document.documentElement.setAttribute("data-theme", "dark");
        else document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("resumepulse_theme", next);
    });
}

function switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });

    if (tabName === "tracker") loadApplications();
    if (tabName === "vault") loadResumes();
    if (tabName === "insights") loadInsights();
}

// ================= HEALTH CHECK =================

async function checkHealth() {
    const pill = document.getElementById("dbStatusPill");
    try {
        const health = await apiFetch("/api/health");
        pill.classList.add("online");
        pill.innerHTML = `<span class="status-dot"></span> ${escapeHtml(health.db.mode.toUpperCase())} Ready`;
    } catch {
        pill.classList.remove("online");
        pill.innerHTML = `<span class="status-dot"></span> Server Offline`;
    }
}

// ================= ANALYZER LAB =================

function updateWordCounters() {
    document.getElementById("resumeWordCount").textContent =
        `${countWords(document.getElementById("resumeInput").value)} words`;
    document.getElementById("jdWordCount").textContent =
        `${countWords(document.getElementById("jdInput").value)} words`;
}

async function handleFileUpload(file) {
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);

    try {
        showToast(`Extracting text from ${file.name}...`);
        const data = await apiFetch("/api/parse-resume", {
            method: "POST",
            body: formData
        });
        document.getElementById("resumeInput").value = data.text;
        state.lastUploadedFileName = data.fileName;
        updateWordCounters();
        showToast(`Loaded ${data.fileName} (${data.wordCount} words)`, "success");
    } catch (err) {
        showToast(err.message, "error");
    }
}

function renderPills(containerId, items, pillClass, emptyText) {
    const el = document.getElementById(containerId);
    if (!items || items.length === 0) {
        el.innerHTML = `<span class="muted-text">${escapeHtml(emptyText)}</span>`;
        return;
    }
    el.innerHTML = items
        .map((item) => `<span class="pill ${pillClass}">${escapeHtml(item)}</span>`)
        .join("");
}

function renderResults(result) {
    state.currentAnalysis = result;
    const studio = document.getElementById("resultsStudio");
    studio.classList.remove("hidden");

    const score = result.matchScore || 0;
    const circumference = 364.42;
    const offset = circumference - (score / 100) * circumference;
    const ring = document.getElementById("scoreRingProgress");
    ring.style.strokeDashoffset = String(offset);
    ring.style.stroke = score >= 80 ? "#059669" : score >= 60 ? "#4f46e5" : score >= 40 ? "#d97706" : "#dc2626";

    document.getElementById("overallScoreValue").textContent = `${score}%`;
    document.getElementById("matchGradeBadge").textContent = result.matchGrade || "Analyzed";

    const providerLabel = result.aiProvider && result.aiProvider !== "local-nlp"
        ? `AI Enhanced (${result.aiProvider})`
        : "Built-in NLP & ATS Engine";
    document.getElementById("aiProviderBadge").textContent = providerLabel;

    const heading = result.company
        ? `${result.jobTitle} @ ${result.company}`
        : (result.jobTitle || "Resume Match Summary");
    document.getElementById("resultRoleHeading").textContent = heading;
    document.getElementById("overallSummaryText").textContent = result.suggestions || "";

    // 4-Pillar breakdown
    const b = result.breakdown || {};
    const pillars = [
        ["pillarSkillVal", "pillarSkillBar", b.skillScore || 0],
        ["pillarSimVal", "pillarSimBar", b.similarityScore || 0],
        ["pillarAtsVal", "pillarAtsBar", b.atsScore || 0],
        ["pillarImpactVal", "pillarImpactBar", b.impactScore || 0]
    ];
    pillars.forEach(([valId, barId, val]) => {
        document.getElementById(valId).textContent = `${val}%`;
        document.getElementById(barId).style.width = `${val}%`;
    });

    // Skills
    document.getElementById("matchedCount").textContent = String(result.matchingSkills.length);
    document.getElementById("missingReqCount").textContent = String((result.missingRequired || []).length);
    document.getElementById("missingPrefCount").textContent = String((result.missingPreferred || []).length);

    renderPills("matchedSkillsList", result.matchingSkills, "pill-match", "No direct skill matches detected.");
    renderPills("missingReqList", result.missingRequired || result.missingSkills, "pill-missing-req", "Zero required skill gaps!");
    renderPills("missingPrefList", result.missingPreferred || [], "pill-missing-pref", "None missing.");
    renderPills("bonusSkillsList", result.bonusSkills || [], "pill-bonus", "None extra detected.");
    renderPills("domainKeywordsList", result.missingDomainKeywords || [], "pill-neutral", "Good domain keyword coverage.");

    // ATS Checklist & Impact Stats
    const audit = result.atsAudit || { checks: {}, impactDetails: {} };
    const c = audit.checks || {};
    const checkItems = [
        ["Email Address", c.hasEmail],
        ["Phone Number", c.hasPhone],
        ["GitHub / LinkedIn URL", c.hasLinks],
        ["Experience / Projects", c.hasExperienceOrProjects],
        ["Education Section", c.hasEducation],
        ["Skills Section", c.hasSkillsSection],
        ["Bullet Formatting", c.hasBulletPoints],
        [`Optimal Length (${audit.wordCount || 0} words)`, c.goodLength]
    ];
    document.getElementById("atsChecklist").innerHTML = checkItems
        .map(([label, ok]) => `
            <div class="audit-item ${ok ? "ok" : "warn"}">
                <span>${ok ? "✓" : "!"}</span>
                <span>${escapeHtml(label)}</span>
            </div>
        `)
        .join("");

    const imp = audit.impactDetails || {};
    const weakHtml = (imp.weakLines || []).length > 0
        ? imp.weakLines.map((w) => `
            <div class="weak-line-box">
                <strong>${escapeHtml(w.issue)}:</strong> "${escapeHtml(w.line.slice(0, 110))}"
            </div>
        `).join("")
        : `<div class="muted-text">No passive bullet starters detected.</div>`;

    document.getElementById("impactStats").innerHTML = `
        <div class="impact-kpis">
            <span><strong>${imp.strongVerbCount || 0}</strong> Strong Action Verbs</span>
            <span><strong>${imp.quantifiedCount || 0}</strong> Quantified Metrics</span>
        </div>
        ${weakHtml}
    `;

    // Category Breakdown
    const cats = Object.entries(result.categoryBreakdown || {});
    document.getElementById("categoryBreakdown").innerHTML = cats.length > 0
        ? `<h4>Category Coverage</h4>` + cats.map(([cat, info]) => {
            const pct = info.total > 0 ? Math.round((info.matched / info.total) * 100) : 0;
            return `
                <div>
                    <div class="cat-row-head">
                        <span>${escapeHtml(cat)}</span>
                        <span>${info.matched}/${info.total} (${pct}%)</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                </div>
            `;
        }).join("")
        : "";

    // Action Plan
    document.getElementById("actionPlanList").innerHTML = (result.actionPlan || [])
        .map((item) => `
            <div class="action-item">
                <span class="priority-tag priority-${escapeHtml(item.priority)}">${escapeHtml(item.priority)}</span>
                <div>
                    <strong>${escapeHtml(item.title)}</strong>
                    <p class="muted-text">${escapeHtml(item.detail)}</p>
                </div>
            </div>
        `)
        .join("");

    // Optional AI Insights
    const aiCard = document.getElementById("aiInsightsCard");
    if (result.aiInsights) {
        aiCard.classList.remove("hidden");
        const ai = result.aiInsights;
        const rewrites = (ai.bulletRewrites || []).map((r) => `
            <div class="rewrite-pair">
                <div><strong>Before:</strong> ${escapeHtml(r.before)}</div>
                <div style="margin-top:4px;color:var(--success)"><strong>After:</strong> ${escapeHtml(r.after)}</div>
            </div>
        `).join("");
        const questions = (ai.interviewQuestions || [])
            .map((q) => `<li>${escapeHtml(q)}</li>`)
            .join("");
        document.getElementById("aiInsightsBody").innerHTML = `
            <p>${escapeHtml(ai.executiveSummary || "")}</p>
            ${rewrites}
            ${questions ? `<h4 style="margin-top:14px">Likely Interview Questions</h4><ul style="padding-left:20px;margin-top:6px">${questions}</ul>` : ""}
        `;
    } else {
        aiCard.classList.add("hidden");
        if (result.aiNote) {
            showToast(`AI note: ${result.aiNote} (used Local NLP)`, "info");
        }
    }

    studio.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function runAnalyze() {
    const resume = document.getElementById("resumeInput").value.trim();
    const jobDescription = document.getElementById("jdInput").value.trim();
    const jobTitle = document.getElementById("jobTitleInput").value.trim();
    const company = document.getElementById("companyInput").value.trim();
    const resumeId = document.getElementById("vaultSelect").value || null;
    const useAi = document.getElementById("useAiToggle").checked;

    if (!resume || !jobDescription) {
        showToast("Please provide both your resume and a job description.", "error");
        return;
    }

    const btn = document.getElementById("analyzeBtn");
    btn.disabled = true;
    btn.textContent = useAi ? "Running NLP + AI Review..." : "Analyzing Match & ATS Audit...";

    try {
        const result = await apiFetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                resume,
                jobDescription,
                jobTitle,
                company,
                resumeId,
                useAi,
                geminiApiKey: sessionStorage.getItem("rp_gemini_key") || "",
                openaiApiKey: sessionStorage.getItem("rp_openai_key") || ""
            })
        });
        renderResults(result);
        showToast(`Analysis complete: ${result.matchScore}% match saved!`, "success");
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        btn.disabled = false;
        btn.textContent = "Analyze Resume & Score Match";
    }
}

function exportAnalysisMarkdown() {
    const r = state.currentAnalysis;
    if (!r) return;
    const lines = [
        `# Resume Match Report — ${r.jobTitle || "Target Role"}${r.company ? ` @ ${r.company}` : ""}`,
        ``,
        `- **Overall Match Score:** ${r.matchScore}% (${r.matchGrade})`,
        `- **Skill Alignment:** ${r.breakdown?.skillScore ?? 0}%`,
        `- **Context Similarity:** ${r.breakdown?.similarityScore ?? 0}%`,
        `- **ATS Readiness:** ${r.breakdown?.atsScore ?? 0}%`,
        `- **Impact & Metrics:** ${r.breakdown?.impactScore ?? 0}%`,
        ``,
        `## Summary`,
        r.suggestions || "",
        ``,
        `## Matching Skills`,
        (r.matchingSkills || []).join(", ") || "None",
        ``,
        `## Missing Skills`,
        (r.missingSkills || []).join(", ") || "None",
        ``,
        `## Prioritized Action Plan`,
        ...(r.actionPlan || []).map((a) => `- **[${a.priority}] ${a.title}:** ${a.detail}`)
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume-report-${(r.company || r.jobTitle || "analysis").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
}

// ================= RESUME VAULT & A/B COMPARE =================

async function loadResumes() {
    try {
        state.resumes = await apiFetch("/api/resumes");
        populateResumeDropdowns();
        renderVaultList();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function populateResumeDropdowns() {
    const vaultSelect = document.getElementById("vaultSelect");
    const appResumeField = document.getElementById("appResumeField");
    const abSelectA = document.getElementById("abSelectA");
    const abSelectB = document.getElementById("abSelectB");

    const optionsHtml = state.resumes
        .map((r) => `<option value="${r.id}">${escapeHtml(r.title)}${r.is_default ? " ★" : ""}</option>`)
        .join("");

    vaultSelect.innerHTML = `<option value="">-- Paste or upload new --</option>${optionsHtml}`;
    appResumeField.innerHTML = `<option value="">-- Unlinked --</option>${optionsHtml}`;

    if (state.resumes.length > 0) {
        abSelectA.innerHTML = optionsHtml;
        abSelectB.innerHTML = optionsHtml;
        if (state.resumes.length > 1) abSelectB.selectedIndex = 1;
    } else {
        abSelectA.innerHTML = `<option value="">Save at least 2 resumes</option>`;
        abSelectB.innerHTML = `<option value="">Save at least 2 resumes</option>`;
    }
}

function renderVaultList() {
    const container = document.getElementById("vaultList");
    if (state.resumes.length === 0) {
        container.innerHTML = `<p class="muted-text">No saved resume versions yet. Save one from the Analyzer or click "+ New Resume Version".</p>`;
        return;
    }

    container.innerHTML = state.resumes
        .map((r) => `
            <div class="vault-item">
                <div class="vault-item-head">
                    <div>
                        <strong>${escapeHtml(r.title)}</strong>
                        ${r.is_default ? `<span class="pill pill-bonus" style="margin-left:6px">Default</span>` : ""}
                        <div class="muted-text">${escapeHtml(r.target_role || "General")} • ${countWords(r.content)} words</div>
                    </div>
                </div>
                <p class="vault-preview">${escapeHtml(r.content)}</p>
                <div class="vault-actions">
                    <button class="btn btn-secondary btn-sm" data-use-resume="${r.id}">Load in Analyzer</button>
                    <button class="btn btn-ghost btn-sm" data-edit-resume="${r.id}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-del-resume="${r.id}">Delete</button>
                </div>
            </div>
        `)
        .join("");

    container.querySelectorAll("[data-use-resume]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const item = state.resumes.find((r) => r.id === Number(btn.dataset.useResume));
            if (!item) return;
            document.getElementById("resumeInput").value = item.content;
            document.getElementById("vaultSelect").value = String(item.id);
            updateWordCounters();
            switchTab("analyzer");
            showToast(`Loaded "${item.title}" into Analyzer`, "success");
        });
    });

    container.querySelectorAll("[data-edit-resume]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const item = state.resumes.find((r) => r.id === Number(btn.dataset.editResume));
            if (!item) return;
            openResumeModal(item);
        });
    });

    container.querySelectorAll("[data-del-resume]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiFetch(`/api/resumes/${btn.dataset.delResume}`, { method: "DELETE" });
                showToast("Resume version deleted");
                loadResumes();
            } catch (err) {
                showToast(err.message, "error");
            }
        });
    });
}

function openResumeModal(resume = null, prefillContent = "") {
    document.getElementById("resumeModalTitle").textContent = resume ? "Edit Resume Version" : "Save Resume Version";
    document.getElementById("vaultIdField").value = resume ? String(resume.id) : "";
    document.getElementById("vaultTitleField").value = resume ? resume.title : "";
    document.getElementById("vaultRoleField").value = resume ? (resume.target_role || "") : "";
    document.getElementById("vaultContentField").value = resume ? resume.content : prefillContent;
    document.getElementById("vaultDefaultField").checked = resume ? Boolean(resume.is_default) : state.resumes.length === 0;
    openModal("resumeModal");
}

async function saveResumeForm(e) {
    e.preventDefault();
    const id = document.getElementById("vaultIdField").value;
    const payload = {
        title: document.getElementById("vaultTitleField").value.trim(),
        targetRole: document.getElementById("vaultRoleField").value.trim(),
        content: document.getElementById("vaultContentField").value.trim(),
        fileName: state.lastUploadedFileName || "",
        isDefault: document.getElementById("vaultDefaultField").checked
    };

    try {
        if (id) {
            await apiFetch(`/api/resumes/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            showToast("Resume version updated!", "success");
        } else {
            await apiFetch("/api/resumes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            showToast("Resume saved to Vault!", "success");
        }
        closeModal("resumeModal");
        loadResumes();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function runAbCompare() {
    const idA = Number(document.getElementById("abSelectA").value);
    const idB = Number(document.getElementById("abSelectB").value);
    const jd = document.getElementById("abJdInput").value.trim();

    const resA = state.resumes.find((r) => r.id === idA);
    const resB = state.resumes.find((r) => r.id === idB);

    if (!resA || !resB) {
        showToast("Please save and select two resume versions first.", "error");
        return;
    }
    if (!jd) {
        showToast("Paste a target job description to compare against.", "error");
        return;
    }

    try {
        const data = await apiFetch("/api/compare", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                resumeAText: resA.content,
                resumeBText: resB.content,
                resumeALabel: resA.title,
                resumeBLabel: resB.title,
                jobDescription: jd
            })
        });

        const box = document.getElementById("abResultBox");
        box.classList.remove("hidden");

        const banner = data.winner === "tie"
            ? `Tie! Both versions scored ${data.A.matchScore}%.`
            : `Winner: <strong>${escapeHtml(data[data.winner].label)}</strong> leads by <strong>${Math.abs(data.scoreDelta)} pts</strong>!`;

        box.innerHTML = `
            <p style="margin-bottom:8px">${banner}</p>
            <div class="ab-compare-grid">
                ${["A", "B"].map((side) => {
                    const item = data[side];
                    const isWinner = data.winner === side;
                    return `
                        <div class="ab-card ${isWinner ? "winner" : ""}">
                            <strong>${escapeHtml(item.label)} ${isWinner ? "🏆" : ""}</strong>
                            <div style="font-size:26px;font-weight:800;margin:6px 0">${item.matchScore}%</div>
                            <div class="muted-text">Skills: ${item.breakdown.skillScore}% • Impact: ${item.breakdown.impactScore}%</div>
                            <div style="margin-top:8px;font-size:12px"><strong>Matched:</strong> ${escapeHtml(item.matchingSkills.join(", ") || "None")}</div>
                            <div style="margin-top:4px;font-size:12px"><strong>Missing:</strong> ${escapeHtml(item.missingSkills.join(", ") || "None")}</div>
                        </div>
                    `;
                }).join("")}
            </div>
        `;
    } catch (err) {
        showToast(err.message, "error");
    }
}

// ================= APPLICATION TRACKER =================

async function loadApplications() {
    const q = document.getElementById("trackerSearchInput").value.trim();
    const status = document.getElementById("trackerStatusFilter").value;
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status && status !== "All") params.set("status", status);

    try {
        state.applications = await apiFetch(`/api/applications?${params.toString()}`);
        document.getElementById("navAppCount").textContent = String(state.applications.length);
        renderKanban();
        renderApplicationsTable();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function renderKanban() {
    const board = document.getElementById("kanbanBoard");
    board.innerHTML = STATUS_COLUMNS.map((status) => {
        const cards = state.applications.filter((a) => a.status === status);
        const cardsHtml = cards.length > 0
            ? cards.map((app) => `
                <article class="kanban-card" draggable="true" data-app-id="${app.id}">
                    <div class="kanban-card-top">
                        <div>
                            <div class="kanban-company">${escapeHtml(app.company)}</div>
                            <div class="kanban-role">${escapeHtml(app.role_title)}</div>
                        </div>
                        <span class="score-chip">${app.match_score || 0}%</span>
                    </div>
                    <div class="kanban-meta">
                        ${app.location ? `<span>📍 ${escapeHtml(app.location)}</span>` : ""}
                        ${app.resume_title ? `<span>📄 ${escapeHtml(app.resume_title)}</span>` : ""}
                        ${app.follow_up_date ? `<span>📅 Follow-up: ${escapeHtml(app.follow_up_date)}</span>` : ""}
                    </div>
                    <div class="kanban-actions">
                        <select data-move-app="${app.id}" aria-label="Change status">
                            ${STATUS_COLUMNS.map((st) => `<option value="${st}" ${st === app.status ? "selected" : ""}>${st}</option>`).join("")}
                        </select>
                        <button class="btn btn-secondary btn-sm" data-edit-app="${app.id}" type="button">Edit</button>
                    </div>
                </article>
            `).join("")
            : `<p class="muted-text" style="font-size:12px">Drop card here</p>`;

        return `
            <div class="kanban-col" data-col-status="${status}">
                <div class="kanban-col-head">
                    <span>${status}</span>
                    <span class="tab-badge">${cards.length}</span>
                </div>
                ${cardsHtml}
            </div>
        `;
    }).join("");

    // Bind quick status select + edit button
    board.querySelectorAll("[data-move-app]").forEach((sel) => {
        sel.addEventListener("change", () => updateAppStatus(Number(sel.dataset.moveApp), sel.value));
    });
    board.querySelectorAll("[data-edit-app]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const app = state.applications.find((a) => a.id === Number(btn.dataset.editApp));
            if (app) openApplicationModal(app);
        });
    });

    // Drag & Drop between Kanban columns
    let draggedId = null;
    board.querySelectorAll(".kanban-card").forEach((card) => {
        card.addEventListener("dragstart", () => {
            draggedId = Number(card.dataset.appId);
        });
    });
    board.querySelectorAll(".kanban-col").forEach((col) => {
        col.addEventListener("dragover", (e) => {
            e.preventDefault();
            col.classList.add("drag-over");
        });
        col.addEventListener("dragleave", () => col.classList.remove("drag-over"));
        col.addEventListener("drop", (e) => {
            e.preventDefault();
            col.classList.remove("drag-over");
            if (draggedId) {
                updateAppStatus(draggedId, col.dataset.colStatus);
                draggedId = null;
            }
        });
    });
}

function renderApplicationsTable() {
    const tbody = document.getElementById("applicationsTableBody");
    if (state.applications.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="muted-text">No applications tracked yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = state.applications
        .map((app) => `
            <tr>
                <td>
                    <strong>${escapeHtml(app.company)}</strong><br>
                    <span class="muted-text">${escapeHtml(app.role_title)}</span>
                </td>
                <td>
                    <select data-tbl-status="${app.id}" style="width:auto">
                        ${STATUS_COLUMNS.map((st) => `<option value="${st}" ${st === app.status ? "selected" : ""}>${st}</option>`).join("")}
                    </select>
                </td>
                <td><span class="score-chip">${app.match_score || 0}%</span></td>
                <td>${escapeHtml(app.resume_title || "Unlinked")}</td>
                <td>${escapeHtml(app.follow_up_date || "-")}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" data-tbl-edit="${app.id}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-tbl-del="${app.id}">Delete</button>
                </td>
            </tr>
        `)
        .join("");

    tbody.querySelectorAll("[data-tbl-status]").forEach((sel) => {
        sel.addEventListener("change", () => updateAppStatus(Number(sel.dataset.tblStatus), sel.value));
    });
    tbody.querySelectorAll("[data-tbl-edit]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const app = state.applications.find((a) => a.id === Number(btn.dataset.tblEdit));
            if (app) openApplicationModal(app);
        });
    });
    tbody.querySelectorAll("[data-tbl-del]").forEach((btn) => {
        btn.addEventListener("click", () => deleteApplication(Number(btn.dataset.tblDel)));
    });
}

async function updateAppStatus(id, status) {
    try {
        await apiFetch(`/api/applications/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status })
        });
        showToast(`Moved to ${status}`, "success");
        loadApplications();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function deleteApplication(id) {
    try {
        await apiFetch(`/api/applications/${id}`, { method: "DELETE" });
        showToast("Application removed");
        loadApplications();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function renderChecklistEditor() {
    const ul = document.getElementById("appChecklistEditor");
    ul.innerHTML = state.currentChecklist
        .map((item, idx) => `
            <li>
                <label>
                    <input type="checkbox" data-chk-toggle="${idx}" ${item.done ? "checked" : ""}>
                    <span style="${item.done ? "text-decoration:line-through;opacity:0.6" : ""}">${escapeHtml(item.text)}</span>
                </label>
                <button type="button" class="btn btn-ghost btn-sm" data-chk-del="${idx}">Remove</button>
            </li>
        `)
        .join("");

    ul.querySelectorAll("[data-chk-toggle]").forEach((cb) => {
        cb.addEventListener("change", () => {
            state.currentChecklist[Number(cb.dataset.chkToggle)].done = cb.checked;
            renderChecklistEditor();
        });
    });
    ul.querySelectorAll("[data-chk-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.currentChecklist.splice(Number(btn.dataset.chkDel), 1);
            renderChecklistEditor();
        });
    });
}

function openApplicationModal(app = null, prefill = null) {
    document.getElementById("appModalTitle").textContent = app ? "Edit Application" : "Track New Application";
    document.getElementById("appIdField").value = app ? String(app.id) : "";
    document.getElementById("appAnalysisIdField").value = app ? (app.analysis_id || "") : (prefill?.analysisId || "");
    document.getElementById("appCompanyField").value = app ? app.company : (prefill?.company || "");
    document.getElementById("appRoleField").value = app ? app.role_title : (prefill?.roleTitle || "");
    document.getElementById("appStatusField").value = app ? app.status : (prefill?.status || "Saved");
    document.getElementById("appScoreField").value = app ? (app.match_score || 0) : (prefill?.matchScore || 0);
    document.getElementById("appLocationField").value = app ? (app.location || "") : "";
    document.getElementById("appSalaryField").value = app ? (app.salary_range || "") : "";
    document.getElementById("appResumeField").value = app ? (app.resume_id || "") : (prefill?.resumeId || "");
    document.getElementById("appUrlField").value = app ? (app.job_url || "") : "";
    document.getElementById("appAppliedDateField").value = app && app.applied_date ? String(app.applied_date).slice(0, 10) : "";
    document.getElementById("appFollowUpField").value = app && app.follow_up_date ? String(app.follow_up_date).slice(0, 10) : "";
    document.getElementById("appNotesField").value = app ? (app.notes || "") : (prefill?.notes || "");

    state.currentChecklist = app
        ? [...(app.prepChecklist || [])]
        : [...(prefill?.checklist || [])];
    renderChecklistEditor();
    openModal("applicationModal");
}

async function saveApplicationForm(e) {
    e.preventDefault();
    const id = document.getElementById("appIdField").value;
    const payload = {
        analysisId: document.getElementById("appAnalysisIdField").value || null,
        resumeId: document.getElementById("appResumeField").value || null,
        company: document.getElementById("appCompanyField").value.trim(),
        roleTitle: document.getElementById("appRoleField").value.trim(),
        status: document.getElementById("appStatusField").value,
        matchScore: Number(document.getElementById("appScoreField").value) || 0,
        location: document.getElementById("appLocationField").value.trim(),
        salaryRange: document.getElementById("appSalaryField").value.trim(),
        jobUrl: document.getElementById("appUrlField").value.trim(),
        appliedDate: document.getElementById("appAppliedDateField").value || null,
        followUpDate: document.getElementById("appFollowUpField").value || null,
        notes: document.getElementById("appNotesField").value.trim(),
        prepChecklist: state.currentChecklist
    };

    try {
        if (id) {
            await apiFetch(`/api/applications/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            showToast("Application updated!", "success");
        } else {
            await apiFetch("/api/applications", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            showToast("Added to Application Tracker!", "success");
        }
        closeModal("applicationModal");
        loadApplications();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function exportApplicationsCsv() {
    if (state.applications.length === 0) {
        showToast("No applications to export.", "error");
        return;
    }
    const headers = ["Company", "Role", "Status", "Match Score", "Location", "Salary", "Applied Date", "Follow-Up", "URL"];
    const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = state.applications.map((a) => [
        a.company, a.role_title, a.status, `${a.match_score}%`,
        a.location, a.salary_range, a.applied_date || "", a.follow_up_date || "", a.job_url || ""
    ].map(escapeCsv).join(","));

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resume-applications.csv";
    link.click();
    URL.revokeObjectURL(url);
}

// ================= INSIGHTS & RADAR =================

async function loadInsights() {
    try {
        const [analytics, history] = await Promise.all([
            apiFetch("/api/analytics"),
            apiFetch("/api/analyses")
        ]);
        state.analyses = history;

        // KPIs
        const t = analytics.totals;
        document.getElementById("analyticsKpis").innerHTML = `
            <div class="kpi-card"><div class="kpi-label">Total Analyses</div><div class="kpi-value">${t.analyses}</div></div>
            <div class="kpi-card"><div class="kpi-label">Avg Match Score</div><div class="kpi-value">${t.avgMatchScore}%</div></div>
            <div class="kpi-card"><div class="kpi-label">Active Pipeline</div><div class="kpi-value">${t.activePipeline}</div></div>
            <div class="kpi-card"><div class="kpi-label">Interview Rate</div><div class="kpi-value">${t.responseRate}%</div></div>
        `;

        // Radar bars
        renderRadarBars("missingRadarBars", analytics.topMissingSkills, "#dc2626", "No recurring skill gaps yet.");
        renderRadarBars("matchedRadarBars", analytics.topMatchedSkills, "#059669", "Run analyses to surface your top strengths.");

        // Score Trend SVG
        renderScoreTrend(analytics.scoreTrend || []);

        // Pipeline stats
        document.getElementById("pipelineStatsList").innerHTML = STATUS_COLUMNS.map((st) => `
            <div class="audit-item">
                <strong style="min-width:110px">${st}</strong>
                <span>${analytics.statusCounts[st] || 0} applications</span>
                <span class="muted-text" style="margin-left:auto">Avg Score: ${analytics.avgScoreByStatus[st] || 0}%</span>
            </div>
        `).join("");

        // History table
        const tbody = document.getElementById("historyTableBody");
        tbody.innerHTML = history.length > 0
            ? history.map((h) => `
                <tr>
                    <td>
                        <strong>${escapeHtml(h.job_title || "Target Role")}</strong>
                        ${h.company ? `<span class="muted-text"> @ ${escapeHtml(h.company)}</span>` : ""}
                    </td>
                    <td><span class="score-chip">${h.match_score}%</span></td>
                    <td>${escapeHtml(h.matchingSkills.slice(0, 4).join(", ") || "-")}</td>
                    <td>${escapeHtml(h.missingSkills.slice(0, 4).join(", ") || "None")}</td>
                    <td class="muted-text">${escapeHtml(String(h.created_at || "").slice(0, 10))}</td>
                    <td>
                        <button class="btn btn-secondary btn-sm" data-view-analysis="${h.id}">Open</button>
                        <button class="btn btn-danger btn-sm" data-del-analysis="${h.id}">Delete</button>
                    </td>
                </tr>
            `).join("")
            : `<tr><td colspan="6" class="muted-text">No analyses saved yet.</td></tr>`;

        tbody.querySelectorAll("[data-view-analysis]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                try {
                    const detail = await apiFetch(`/api/analyses/${btn.dataset.viewAnalysis}`);
                    document.getElementById("resumeInput").value = detail.resume || "";
                    document.getElementById("jdInput").value = detail.job_description || "";
                    document.getElementById("jobTitleInput").value = detail.job_title || "";
                    document.getElementById("companyInput").value = detail.company || "";
                    updateWordCounters();
                    switchTab("analyzer");
                    renderResults({
                        id: detail.id,
                        jobTitle: detail.job_title,
                        company: detail.company,
                        matchScore: detail.match_score,
                        matchGrade: detail.matchGrade || "Saved",
                        breakdown: detail.breakdown || {
                            skillScore: detail.skill_score,
                            similarityScore: detail.similarity_score,
                            atsScore: detail.ats_score,
                            impactScore: detail.impact_score
                        },
                        matchingSkills: detail.matchingSkills,
                        missingSkills: detail.missingSkills,
                        missingRequired: detail.missingRequired || detail.missingSkills,
                        missingPreferred: detail.missingPreferred || [],
                        bonusSkills: detail.bonusSkills,
                        missingDomainKeywords: detail.missingDomainKeywords || [],
                        categoryBreakdown: detail.categoryBreakdown || {},
                        atsAudit: detail.atsAudit || { checks: {}, impactDetails: {} },
                        suggestions: detail.suggestions,
                        actionPlan: detail.actionPlan || [],
                        aiInsights: detail.aiInsights || null,
                        aiProvider: detail.ai_provider
                    });
                } catch (err) {
                    showToast(err.message, "error");
                }
            });
        });

        tbody.querySelectorAll("[data-del-analysis]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                try {
                    await apiFetch(`/api/analyses/${btn.dataset.delAnalysis}`, { method: "DELETE" });
                    showToast("Analysis deleted");
                    loadInsights();
                } catch (err) {
                    showToast(err.message, "error");
                }
            });
        });
    } catch (err) {
        showToast(err.message, "error");
    }
}

function renderRadarBars(containerId, items, color, emptyText) {
    const el = document.getElementById(containerId);
    if (!items || items.length === 0) {
        el.innerHTML = `<p class="muted-text">${escapeHtml(emptyText)}</p>`;
        return;
    }
    const maxCount = Math.max(...items.map((i) => i.count), 1);
    el.innerHTML = items.map((item) => {
        const pct = Math.round((item.count / maxCount) * 100);
        return `
            <div>
                <div class="radar-row-head">
                    <strong>${escapeHtml(item.skill)}</strong>
                    <span class="muted-text">${item.count} job(s)</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill" style="width:${pct}%;background:${color}"></div>
                </div>
            </div>
        `;
    }).join("");
}

function renderScoreTrend(points) {
    const container = document.getElementById("scoreTrendChart");
    if (!points || points.length === 0) {
        container.innerHTML = `<p class="muted-text">Run at least 1 analysis to visualize your score trend.</p>`;
        return;
    }

    const w = 480;
    const h = 150;
    const padX = 28;
    const padY = 20;
    const stepX = points.length > 1 ? (w - padX * 2) / (points.length - 1) : 0;

    const coords = points.map((p, idx) => {
        const x = points.length > 1 ? padX + idx * stepX : w / 2;
        const y = h - padY - ((p.score / 100) * (h - padY * 2));
        return { x, y, ...p };
    });

    const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const dots = coords.map((c) => `
        <circle cx="${c.x}" cy="${c.y}" r="5" fill="#4f46e5">
            <title>${escapeHtml(c.label)}: ${c.score}%</title>
        </circle>
        <text x="${c.x}" y="${c.y - 10}" text-anchor="middle" font-size="11" fill="currentColor">${c.score}%</text>
    `).join("");

    container.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;max-height:170px">
            <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="var(--border)" stroke-width="1"/>
            ${points.length > 1 ? `<polyline fill="none" stroke="#4f46e5" stroke-width="2.5" points="${polyline}" />` : ""}
            ${dots}
        </svg>
    `;
}

// ================= INIT & EVENT BINDINGS =================

document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    checkHealth();
    loadResumes();
    loadApplications();

    // Navigation
    document.querySelectorAll(".nav-tab").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Modal closers
    document.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", () => closeModal(el.dataset.closeModal));
    });

    // Word counters
    document.getElementById("resumeInput").addEventListener("input", updateWordCounters);
    document.getElementById("jdInput").addEventListener("input", updateWordCounters);

    // Preset loader
    document.getElementById("samplePresetSelect").addEventListener("change", (e) => {
        const key = e.target.value;
        if (!key || !SAMPLE_PRESETS[key]) return;
        const p = SAMPLE_PRESETS[key];
        document.getElementById("jobTitleInput").value = p.jobTitle;
        document.getElementById("companyInput").value = p.company;
        document.getElementById("resumeInput").value = p.resume;
        document.getElementById("jdInput").value = p.jd;
        updateWordCounters();
        showToast(`Loaded "${p.jobTitle}" preset`, "info");
    });

    // Vault selector in analyzer
    document.getElementById("vaultSelect").addEventListener("change", (e) => {
        const id = Number(e.target.value);
        const found = state.resumes.find((r) => r.id === id);
        if (found) {
            document.getElementById("resumeInput").value = found.content;
            updateWordCounters();
        }
    });

    // File upload + drag & drop
    document.getElementById("resumeFileInput").addEventListener("change", (e) => {
        if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
        e.target.value = "";
    });
    const dropZone = document.getElementById("resumeDropZone");
    dropZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropZone.classList.add("drag-over");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
    dropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropZone.classList.remove("drag-over");
        if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
    });

    // Analyzer actions
    document.getElementById("clearInputsBtn").addEventListener("click", () => {
        document.getElementById("resumeInput").value = "";
        document.getElementById("jdInput").value = "";
        document.getElementById("jobTitleInput").value = "";
        document.getElementById("companyInput").value = "";
        updateWordCounters();
    });
    document.getElementById("analyzeBtn").addEventListener("click", runAnalyze);
    document.getElementById("exportReportBtn").addEventListener("click", exportAnalysisMarkdown);

    document.getElementById("saveToVaultBtn").addEventListener("click", () => {
        const text = document.getElementById("resumeInput").value.trim();
        if (!text) {
            showToast("Paste or upload a resume first.", "error");
            return;
        }
        openResumeModal(null, text);
    });

    document.getElementById("promoteToTrackerBtn").addEventListener("click", () => {
        const r = state.currentAnalysis;
        if (!r) return;
        const missingChecklist = (r.missingRequired || []).slice(0, 3).map((s) => ({
            text: `Add / highlight ${s} evidence`,
            done: false
        }));
        openApplicationModal(null, {
            analysisId: r.id,
            resumeId: document.getElementById("vaultSelect").value || "",
            company: r.company || "",
            roleTitle: r.jobTitle || "Target Role",
            status: "Tailoring",
            matchScore: r.matchScore,
            notes: r.suggestions || "",
            checklist: missingChecklist
        });
    });

    // Tracker actions
    document.getElementById("trackerSearchInput").addEventListener("input", loadApplications);
    document.getElementById("trackerStatusFilter").addEventListener("change", loadApplications);
    document.getElementById("viewKanbanBtn").addEventListener("click", () => {
        state.trackerView = "kanban";
        document.getElementById("viewKanbanBtn").classList.add("active");
        document.getElementById("viewTableBtn").classList.remove("active");
        document.getElementById("kanbanBoard").classList.remove("hidden");
        document.getElementById("tableView").classList.add("hidden");
    });
    document.getElementById("viewTableBtn").addEventListener("click", () => {
        state.trackerView = "table";
        document.getElementById("viewTableBtn").classList.add("active");
        document.getElementById("viewKanbanBtn").classList.remove("active");
        document.getElementById("tableView").classList.remove("hidden");
        document.getElementById("kanbanBoard").classList.add("hidden");
    });

    document.getElementById("newApplicationBtn").addEventListener("click", () => openApplicationModal());
    document.getElementById("applicationForm").addEventListener("submit", saveApplicationForm);
    document.getElementById("addChecklistItemBtn").addEventListener("click", () => {
        const input = document.getElementById("newChecklistItemInput");
        const val = input.value.trim();
        if (!val) return;
        state.currentChecklist.push({ text: val, done: false });
        input.value = "";
        renderChecklistEditor();
    });
    document.getElementById("exportCsvBtn").addEventListener("click", exportApplicationsCsv);
    document.getElementById("seedDemoBtn").addEventListener("click", async () => {
        try {
            const res = await apiFetch("/api/seed-demo", { method: "POST" });
            showToast(res.message, res.seeded ? "success" : "info");
            loadResumes();
            loadApplications();
        } catch (err) {
            showToast(err.message, "error");
        }
    });

    // Vault & A/B Compare
    document.getElementById("newResumeBtn").addEventListener("click", () => openResumeModal());
    document.getElementById("resumeForm").addEventListener("submit", saveResumeForm);
    document.getElementById("runCompareBtn").addEventListener("click", runAbCompare);

    // AI Settings Modal
    document.getElementById("openAiSettingsBtn").addEventListener("click", () => {
        document.getElementById("geminiKeyInput").value = sessionStorage.getItem("rp_gemini_key") || "";
        document.getElementById("openaiKeyInput").value = sessionStorage.getItem("rp_openai_key") || "";
        openModal("aiSettingsModal");
    });
    document.getElementById("aiSettingsForm").addEventListener("submit", (e) => {
        e.preventDefault();
        sessionStorage.setItem("rp_gemini_key", document.getElementById("geminiKeyInput").value.trim());
        sessionStorage.setItem("rp_openai_key", document.getElementById("openaiKeyInput").value.trim());
        closeModal("aiSettingsModal");
        showToast("AI settings saved for this browser session.", "success");
    });
    document.getElementById("clearAiKeysBtn").addEventListener("click", () => {
        sessionStorage.removeItem("rp_gemini_key");
        sessionStorage.removeItem("rp_openai_key");
        document.getElementById("geminiKeyInput").value = "";
        document.getElementById("openaiKeyInput").value = "";
        showToast("Cleared session API keys.");
    });
});
