const SKILL_TAXONOMY = [
    // Languages
    { name: "JavaScript", category: "Languages", aliases: ["javascript", "js", "ecmascript", "es6", "es2022"] },
    { name: "TypeScript", category: "Languages", aliases: ["typescript", "ts"] },
    { name: "Python", category: "Languages", aliases: ["python", "python3", "py"] },
    { name: "Java", category: "Languages", aliases: ["java", "core java", "java 8", "java 17", "java 21"] },
    { name: "C++", category: "Languages", aliases: ["c++", "cpp"] },
    { name: "C#", category: "Languages", aliases: ["c#", "csharp", ".net", "dotnet"] },
    { name: "C", category: "Languages", aliases: ["c language", "c programming"] },
    { name: "Go", category: "Languages", aliases: ["golang", "go language"] },
    { name: "Rust", category: "Languages", aliases: ["rust", "rustlang"] },
    { name: "SQL", category: "Languages", aliases: ["sql", "t-sql", "pl/sql"] },
    { name: "PHP", category: "Languages", aliases: ["php", "laravel"] },
    { name: "Ruby", category: "Languages", aliases: ["ruby", "ruby on rails", "rails"] },
    { name: "Kotlin", category: "Languages", aliases: ["kotlin"] },
    { name: "Swift", category: "Languages", aliases: ["swift", "swiftui"] },
    { name: "Bash / Shell", category: "Languages", aliases: ["bash", "shell scripting", "powershell", "zsh"] },

    // Frontend
    { name: "HTML", category: "Frontend", aliases: ["html", "html5", "semantic html"] },
    { name: "CSS", category: "Frontend", aliases: ["css", "css3", "flexbox", "css grid"] },
    { name: "React", category: "Frontend", aliases: ["react", "reactjs", "react.js", "react hooks"] },
    { name: "Next.js", category: "Frontend", aliases: ["next.js", "nextjs"] },
    { name: "Angular", category: "Frontend", aliases: ["angular", "angularjs"] },
    { name: "Vue.js", category: "Frontend", aliases: ["vue", "vue.js", "vuejs", "nuxt"] },
    { name: "Tailwind CSS", category: "Frontend", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
    { name: "Redux", category: "Frontend", aliases: ["redux", "redux toolkit", "zustand"] },
    { name: "Webpack / Vite", category: "Frontend", aliases: ["webpack", "vite", "bundler"] },
    { name: "Accessibility (a11y)", category: "Frontend", aliases: ["accessibility", "wcag", "aria", "a11y"] },

    // Backend & APIs
    { name: "Node.js", category: "Backend & APIs", aliases: ["node.js", "nodejs", "node"] },
    { name: "Express.js", category: "Backend & APIs", aliases: ["express", "express.js", "expressjs"] },
    { name: "Spring Boot", category: "Backend & APIs", aliases: ["spring boot", "spring", "spring mvc"] },
    { name: "Django", category: "Backend & APIs", aliases: ["django", "django rest framework", "drf"] },
    { name: "Flask", category: "Backend & APIs", aliases: ["flask"] },
    { name: "FastAPI", category: "Backend & APIs", aliases: ["fastapi"] },
    { name: "REST API", category: "Backend & APIs", aliases: ["rest api", "restful", "rest apis", "restful apis"] },
    { name: "GraphQL", category: "Backend & APIs", aliases: ["graphql", "apollo"] },
    { name: "Microservices", category: "Backend & APIs", aliases: ["microservices", "microservice architecture", "event-driven"] },
    { name: "Authentication / JWT", category: "Backend & APIs", aliases: ["jwt", "oauth", "oauth2", "authentication", "rbac", "sso"] },
    { name: "WebSockets", category: "Backend & APIs", aliases: ["websocket", "websockets", "socket.io"] },

    // Databases
    { name: "MySQL", category: "Databases", aliases: ["mysql"] },
    { name: "PostgreSQL", category: "Databases", aliases: ["postgresql", "postgres"] },
    { name: "MongoDB", category: "Databases", aliases: ["mongodb", "mongo", "mongoose"] },
    { name: "SQLite", category: "Databases", aliases: ["sqlite"] },
    { name: "Redis", category: "Databases", aliases: ["redis", "caching"] },
    { name: "Firebase", category: "Databases", aliases: ["firebase", "firestore"] },
    { name: "Elasticsearch", category: "Databases", aliases: ["elasticsearch", "opensearch"] },
    { name: "Database Design", category: "Databases", aliases: ["database design", "schema design", "normalization", "indexing"] },

    // Cloud & DevOps
    { name: "Git", category: "Cloud & DevOps", aliases: ["git", "version control"] },
    { name: "GitHub", category: "Cloud & DevOps", aliases: ["github", "github actions"] },
    { name: "Docker", category: "Cloud & DevOps", aliases: ["docker", "containerization", "containers"] },
    { name: "Kubernetes", category: "Cloud & DevOps", aliases: ["kubernetes", "k8s", "helm"] },
    { name: "AWS", category: "Cloud & DevOps", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "rds"] },
    { name: "Azure", category: "Cloud & DevOps", aliases: ["azure", "microsoft azure"] },
    { name: "GCP", category: "Cloud & DevOps", aliases: ["gcp", "google cloud", "google cloud platform"] },
    { name: "CI/CD", category: "Cloud & DevOps", aliases: ["ci/cd", "cicd", "jenkins", "gitlab ci", "continuous integration"] },
    { name: "Linux", category: "Cloud & DevOps", aliases: ["linux", "ubuntu", "unix"] },
    { name: "Terraform", category: "Cloud & DevOps", aliases: ["terraform", "infrastructure as code", "iac"] },
    { name: "Nginx", category: "Cloud & DevOps", aliases: ["nginx", "reverse proxy", "load balancer"] },

    // AI, ML & Data
    { name: "Machine Learning", category: "AI & Data", aliases: ["machine learning", "ml", "scikit-learn", "sklearn"] },
    { name: "Artificial Intelligence", category: "AI & Data", aliases: ["artificial intelligence", "ai", "generative ai", "genai"] },
    { name: "Deep Learning", category: "AI & Data", aliases: ["deep learning", "neural networks", "pytorch", "tensorflow", "keras"] },
    { name: "NLP", category: "AI & Data", aliases: ["nlp", "natural language processing", "spacy", "hugging face", "transformers"] },
    { name: "LLM / Prompt Engineering", category: "AI & Data", aliases: ["llm", "llms", "large language models", "rag", "langchain", "prompt engineering", "openai api", "gemini api"] },
    { name: "Pandas / NumPy", category: "AI & Data", aliases: ["pandas", "numpy", "scipy"] },
    { name: "Data Visualization", category: "AI & Data", aliases: ["tableau", "power bi", "matplotlib", "seaborn", "data visualization"] },
    { name: "Data Analysis", category: "AI & Data", aliases: ["data analysis", "data analytics", "etl", "data pipeline"] },

    // CS Fundamentals & Testing
    { name: "Data Structures", category: "CS Fundamentals", aliases: ["data structures", "dsa"] },
    { name: "Algorithms", category: "CS Fundamentals", aliases: ["algorithms", "algorithmic", "dsa"] },
    { name: "OOP", category: "CS Fundamentals", aliases: ["oop", "object oriented programming", "object-oriented"] },
    { name: "System Design", category: "CS Fundamentals", aliases: ["system design", "distributed systems", "scalability", "high availability"] },
    { name: "Operating Systems", category: "CS Fundamentals", aliases: ["operating systems", "concurrency", "multithreading"] },
    { name: "Computer Networks", category: "CS Fundamentals", aliases: ["computer networks", "tcp/ip", "http", "dns"] },
    { name: "Unit & Integration Testing", category: "Testing & QA", aliases: ["unit testing", "integration testing", "jest", "pytest", "junit", "mocha", "vitest", "tdd"] },
    { name: "End-to-End Testing", category: "Testing & QA", aliases: ["playwright", "cypress", "selenium", "e2e testing"] },

    // Product & Workflow
    { name: "Agile / Scrum", category: "Product & Workflow", aliases: ["agile", "scrum", "kanban", "sprint", "jira"] },
    { name: "Figma / UI Design", category: "Product & Workflow", aliases: ["figma", "ui/ux", "ux design", "wireframing", "prototyping"] },
    { name: "Communication & Leadership", category: "Product & Workflow", aliases: ["cross-functional", "stakeholder", "mentoring", "technical documentation", "team leadership"] }
];

const STOPWORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have", "in", "is",
    "it", "its", "of", "on", "or", "that", "the", "to", "was", "were", "will", "with", "we",
    "you", "your", "our", "their", "this", "these", "those", "who", "what", "when", "where",
    "which", "while", "can", "could", "should", "would", "may", "might", "must", "about",
    "above", "across", "after", "all", "also", "any", "because", "been", "being", "between",
    "both", "but", "each", "either", "etc", "few", "into", "more", "most", "much", "no", "not",
    "only", "other", "over", "per", "same", "some", "such", "than", "then", "there", "through",
    "under", "up", "use", "using", "used", "very", "well", "within", "without", "work", "working",
    "years", "year", "experience", "role", "position", "team", "company", "candidate", "looking",
    "seeking", "ability", "strong", "good", "knowledge", "understanding", "skills", "skill",
    "responsibilities", "requirements", "required", "preferred", "plus", "minimum", "degree",
    "bachelor", "bachelors", "master", "masters", "science", "computer", "engineering", "related",
    "field", "join", "help", "build", "building", "develop", "developing", "job", "description",
    "resume", "summary", "projects", "education", "intern", "internship", "developer", "engineer"
]);

const STRONG_ACTION_VERBS = new Set([
    "accelerated", "architected", "automated", "built", "collaborated", "consolidated",
    "converted", "created", "debugged", "decreased", "delivered", "deployed", "designed",
    "developed", "devised", "diagnosed", "eliminated", "enabled", "engineered", "enhanced",
    "established", "evaluated", "executed", "expanded", "expedited", "extracted", "formulated",
    "generated", "hardened", "identified", "implemented", "improved", "increased", "initiated",
    "integrated", "introduced", "launched", "led", "leveraged", "maintained", "mentored",
    "migrated", "modeled", "modernized", "monitored", "optimized", "orchestrated", "overhauled",
    "pioneered", "predicted", "processed", "produced", "programmed", "prototyped", "published",
    "rebuilt", "reduced", "reengineered", "refactored", "resolved", "revamped", "scaled",
    "secured", "shipped", "simplified", "solved", "spearheaded", "standardized", "streamlined",
    "structured", "supervised", "tested", "trained", "transformed", "tuned", "unified",
    "upgraded", "validated", "visualized"
]);

const WEAK_PHRASES = [
    "responsible for",
    "worked on",
    "helped with",
    "assisted with",
    "assisted in",
    "duties included",
    "tasked with",
    "participated in",
    "involved in",
    "familiar with"
];

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildAliasRegex(alias) {
    const escaped = escapeRegex(alias.toLowerCase());
    // Use boundary guards that handle symbols like c++, c#, .net, node.js
    return new RegExp(`(^|[^a-z0-9_+#.])${escaped}([^a-z0-9_+#]|$)`, "i");
}

const COMPILED_TAXONOMY = SKILL_TAXONOMY.map((skill) => ({
    ...skill,
    patterns: skill.aliases.map((alias) => buildAliasRegex(alias))
}));

function hasSkill(text, compiledSkill) {
    return compiledSkill.patterns.some((re) => re.test(text));
}

function detectJdPreference(jobDescription) {
    const lines = jobDescription.split(/\r?\n/);
    const requiredTextParts = [];
    const preferredTextParts = [];
    let inPreferredSection = false;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        const lower = line.toLowerCase();

        if (/^(preferred|nice to have|bonus|good to have|optional|plus)\b[:\s-]*$/.test(lower) ||
            /\b(preferred qualifications|nice to have|bonus skills|good to have)\b/.test(lower)) {
            inPreferredSection = true;
            preferredTextParts.push(line);
            continue;
        }
        if (/^(required|requirements|must have|qualifications|minimum qualifications|core skills|responsibilities)\b/.test(lower)) {
            inPreferredSection = false;
            requiredTextParts.push(line);
            continue;
        }

        if (inPreferredSection || /\b(nice to have|preferred|bonus|a plus|optional)\b/.test(lower)) {
            preferredTextParts.push(line);
        } else {
            requiredTextParts.push(line);
        }
    }

    return {
        requiredText: requiredTextParts.join("\n"),
        preferredText: preferredTextParts.join("\n")
    };
}

function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9+#./-]+/g, " ")
        .split(/\s+/)
        .map((t) => t.replace(/^[./-]+|[./-]+$/g, ""))
        .filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
}

function computeCosineSimilarity(textA, textB) {
    const tokensA = tokenize(textA);
    const tokensB = tokenize(textB);
    if (tokensA.length === 0 || tokensB.length === 0) return 0;

    const makeNgrams = (tokens) => {
        const counts = new Map();
        for (let i = 0; i < tokens.length; i++) {
            const unigram = tokens[i];
            counts.set(unigram, (counts.get(unigram) || 0) + 1);
            if (i < tokens.length - 1) {
                const bigram = `${tokens[i]} ${tokens[i + 1]}`;
                counts.set(bigram, (counts.get(bigram) || 0) + 1.4);
            }
        }
        return counts;
    };

    const vecA = makeNgrams(tokensA);
    const vecB = makeNgrams(tokensB);

    let dot = 0;
    let magA = 0;
    let magB = 0;

    for (const [term, valA] of vecA.entries()) {
        magA += valA * valA;
        if (vecB.has(term)) {
            dot += valA * vecB.get(term);
        }
    }
    for (const valB of vecB.values()) {
        magB += valB * valB;
    }

    if (magA === 0 || magB === 0) return 0;
    const rawCosine = dot / (Math.sqrt(magA) * Math.sqrt(magB));
    // Calibrate cosine (typically 0.10–0.65 for real resumes/JDs) onto a clear 0–100 scale
    return Math.min(100, Math.round(rawCosine * 155));
}

function extractMissingDomainKeywords(resumeText, jobDescription, matchedSkillNames, missingSkillNames) {
    const skillTokens = new Set();
    for (const s of [...matchedSkillNames, ...missingSkillNames]) {
        s.toLowerCase().split(/[\s/]+/).forEach((part) => skillTokens.add(part));
    }

    const resumeSet = new Set(tokenize(resumeText));
    const jdTokens = tokenize(jobDescription);
    const freq = new Map();

    for (const tok of jdTokens) {
        if (tok.length < 4) continue;
        if (skillTokens.has(tok) || resumeSet.has(tok)) continue;
        freq.set(tok, (freq.get(tok) || 0) + 1);
    }

    return Array.from(freq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([word]) => word);
}

function analyzeAtsAndImpact(resumeText) {
    const lines = resumeText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;

    const checks = {
        hasEmail: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resumeText),
        hasPhone: /(\+?\d[\d\s()-]{7,}\d)/.test(resumeText),
        hasLinks: /(github\.com|linkedin\.com|https?:\/\/|portfolio)/i.test(resumeText),
        hasExperienceOrProjects: /\b(experience|internship|employment|work history|projects)\b/i.test(resumeText),
        hasEducation: /\b(education|university|college|b\.?tech|b\.?e\.?|bachelor|master|gpa|cgpa)\b/i.test(resumeText),
        hasSkillsSection: /\b(skills|technologies|tech stack|competencies|tools)\b/i.test(resumeText),
        hasBulletPoints: lines.some((l) => /^[-*•▪●]/.test(l)) || lines.length >= 6,
        goodLength: wordCount >= 180 && wordCount <= 950
    };

    let atsPoints = 0;
    if (checks.hasEmail) atsPoints += 14;
    if (checks.hasPhone) atsPoints += 10;
    if (checks.hasLinks) atsPoints += 14;
    if (checks.hasExperienceOrProjects) atsPoints += 18;
    if (checks.hasEducation) atsPoints += 14;
    if (checks.hasSkillsSection) atsPoints += 14;
    if (checks.hasBulletPoints) atsPoints += 8;
    if (checks.goodLength) atsPoints += 8;
    else if (wordCount >= 80) atsPoints += 4;

    const atsScore = Math.min(100, atsPoints);

    // Impact & Action-Verb Analysis
    let strongVerbCount = 0;
    let quantifiedCount = 0;
    const weakLines = [];
    const unquantifiedExamples = [];
    const strongExamples = [];

    for (const line of lines) {
        const clean = line.replace(/^[-*•▪●\d.)\s]+/, "").trim();
        if (clean.split(/\s+/).length < 4) continue;
        const lower = clean.toLowerCase();

        const firstWord = lower.split(/\s+/)[0].replace(/[^a-z]/g, "");
        const hasStrongVerb = STRONG_ACTION_VERBS.has(firstWord);
        const hasMetrics = /(\d+%|\$\d+|\d+x\b|\b\d{2,}\b|\b\d+\s*(ms|sec|s|users|requests|req\/s|hours|days|projects|repos|clients)\b)/i.test(clean);

        if (hasStrongVerb) strongVerbCount++;
        if (hasMetrics) quantifiedCount++;

        if (hasStrongVerb && hasMetrics && strongExamples.length < 3) {
            strongExamples.push(clean);
        }

        const weakFound = WEAK_PHRASES.find((phrase) => lower.includes(phrase));
        if (weakFound && weakLines.length < 3) {
            weakLines.push({ line: clean, issue: `Uses passive phrase "${weakFound}"` });
        } else if (/^[-*•▪●]/.test(line) && !hasMetrics && unquantifiedExamples.length < 3) {
            unquantifiedExamples.push(clean);
        }
    }

    const totalContentLines = Math.max(
        1,
        lines.filter((l) => l.replace(/^[-*•▪●\d.)\s]+/, "").trim().split(/\s+/).length >= 4).length
    );
    const verbRatio = Math.min(1, strongVerbCount / Math.min(8, totalContentLines));
    const metricRatio = Math.min(1, quantifiedCount / Math.min(5, totalContentLines));
    const weakPenalty = Math.min(20, weakLines.length * 8);

    const impactScore = Math.max(
        15,
        Math.min(100, Math.round(25 + verbRatio * 40 + metricRatio * 35 - weakPenalty))
    );

    return {
        wordCount,
        checks,
        atsScore,
        impactScore,
        impactDetails: {
            strongVerbCount,
            quantifiedCount,
            weakLines,
            unquantifiedExamples,
            strongExamples
        }
    };
}

function inferRoleMetadata(jobDescription) {
    const lines = jobDescription
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    let inferredTitle = "";
    let inferredCompany = "";

    for (const line of lines.slice(0, 6)) {
        const roleMatch = line.match(/(?:looking for|hiring|role|position|job title)\s*(?:a|an|:|-)?\s*([A-Za-z0-9/+\s-]{3,50})/i);
        if (roleMatch && !inferredTitle) {
            inferredTitle = roleMatch[1].replace(/[.,;]+$/, "").trim();
        }
        const companyMatch = line.match(/\bat\s+([A-Z][A-Za-z0-9&.\s-]{2,35})/);
        if (companyMatch && !inferredCompany) {
            inferredCompany = companyMatch[1].replace(/[.,;]+$/, "").trim();
        }
    }

    if (!inferredTitle && lines[0] && lines[0].length <= 65) {
        inferredTitle = lines[0].replace(/^(job description|role|title)\s*[:|-]\s*/i, "").trim();
    }

    return {
        inferredTitle: inferredTitle || "Target Role",
        inferredCompany
    };
}

function buildSuggestions({
    matchScore,
    skillScore,
    atsAudit,
    missingRequired,
    missingPreferred,
    missingDomainKeywords,
    matchingSkills
}) {
    const actionPlan = [];

    if (missingRequired.length > 0) {
        actionPlan.push({
            priority: "P0",
            title: "Bridge Core Required Skill Gaps",
            detail: `Add verified project evidence or coursework for: ${missingRequired.slice(0, 6).join(", ")}.`
        });
    }

    if (missingPreferred.length > 0) {
        actionPlan.push({
            priority: "P1",
            title: "Differentiate with Preferred Skills",
            detail: `Incorporating bonus skills (${missingPreferred.slice(0, 4).join(", ")}) will push your profile into top-tier shortlists.`
        });
    }

    if (atsAudit.impactDetails.quantifiedCount < 2) {
        actionPlan.push({
            priority: "P0",
            title: "Quantify Project & Experience Impact",
            detail: "Add measurable outcomes (e.g., 'Reduced API latency by 38%', 'Served 1,200+ users', 'Automated 12 hrs/week of manual QA')."
        });
    }

    if (atsAudit.impactDetails.weakLines.length > 0) {
        actionPlan.push({
            priority: "P1",
            title: "Replace Passive Phrasing",
            detail: `Rewrite lines starting with passive phrases (${atsAudit.impactDetails.weakLines.map((w) => w.issue).join("; ")}) using strong action verbs like Engineered, Architected, or Optimized.`
        });
    }

    if (!atsAudit.checks.hasLinks || !atsAudit.checks.hasEmail) {
        const missingMeta = [];
        if (!atsAudit.checks.hasEmail) missingMeta.push("email");
        if (!atsAudit.checks.hasLinks) missingMeta.push("GitHub/LinkedIn/portfolio URL");
        actionPlan.push({
            priority: "P1",
            title: "Complete ATS Contact Header",
            detail: `Include your ${missingMeta.join(" and ")} at the top so automated parsers and recruiters can reach and verify your work.`
        });
    }

    if (!atsAudit.checks.goodLength) {
        actionPlan.push({
            priority: "P2",
            title: "Optimize Resume Length",
            detail: atsAudit.wordCount < 180
                ? `Your resume is quite brief (${atsAudit.wordCount} words). Expand project bullets with architecture, stack, and results.`
                : `Your resume is dense (${atsAudit.wordCount} words). Trim older/irrelevant details to stay crisp (300–750 words).`
        });
    }

    if (missingDomainKeywords.length > 0) {
        actionPlan.push({
            priority: "P2",
            title: "Mirror Job Description Terminology",
            detail: `Naturally weave relevant JD context keywords into your bullets where truthful: ${missingDomainKeywords.slice(0, 5).join(", ")}.`
        });
    }

    if (actionPlan.length === 0) {
        actionPlan.push({
            priority: "P2",
            title: "Strong Alignment — Final Polish",
            detail: `Great coverage (${matchingSkills.length} matching skills, ${skillScore}% skill alignment). Reorder your top 2 projects to spotlight the exact stack in the JD.`
        });
    }

    let summary = "";
    if (matchScore >= 80) {
        summary = "Strong match! Your resume aligns closely with the role requirements, ATS structure, and impact signals.";
    } else if (matchScore >= 62) {
        summary = "Competitive match. Addressing the top missing skills and quantifying 2–3 bullets will significantly boost shortlisting odds.";
    } else if (matchScore >= 42) {
        summary = "Moderate match. Tailor your skills section and project bullets to reflect the core stack requested in the job description.";
    } else {
        summary = "Early fit. Focus on building or highlighting projects covering the core required skills before submitting.";
    }

    return { summary, actionPlan };
}

function analyzeResume(resumeText, jobDescription) {
    const cleanResume = (resumeText || "").trim();
    const cleanJd = (jobDescription || "").trim();

    const { requiredText, preferredText } = detectJdPreference(cleanJd);

    const matchingSkills = [];
    const missingSkills = [];
    const missingRequired = [];
    const missingPreferred = [];
    const bonusSkills = [];
    const categoryBreakdown = {};

    let earnedSkillWeight = 0;
    let totalSkillWeight = 0;

    for (const skill of COMPILED_TAXONOMY) {
        const inRequired = hasSkill(requiredText, skill);
        const inPreferred = !inRequired && hasSkill(preferredText, skill);
        const inJd = inRequired || inPreferred || hasSkill(cleanJd, skill);
        const inResume = hasSkill(cleanResume, skill);

        if (inJd) {
            const weight = inPreferred ? 0.6 : 1.0;
            totalSkillWeight += weight;

            if (!categoryBreakdown[skill.category]) {
                categoryBreakdown[skill.category] = { matched: 0, total: 0, matchedList: [], missingList: [] };
            }
            categoryBreakdown[skill.category].total += 1;

            if (inResume) {
                earnedSkillWeight += weight;
                matchingSkills.push(skill.name);
                categoryBreakdown[skill.category].matched += 1;
                categoryBreakdown[skill.category].matchedList.push(skill.name);
            } else {
                missingSkills.push(skill.name);
                categoryBreakdown[skill.category].missingList.push(skill.name);
                if (inPreferred) {
                    missingPreferred.push(skill.name);
                } else {
                    missingRequired.push(skill.name);
                }
            }
        } else if (inResume) {
            bonusSkills.push(skill.name);
        }
    }

    const similarityScore = computeCosineSimilarity(cleanResume, cleanJd);
    const skillScore = totalSkillWeight > 0
        ? Math.round((earnedSkillWeight / totalSkillWeight) * 100)
        : similarityScore;

    const atsAudit = analyzeAtsAndImpact(cleanResume);

    const matchScore = totalSkillWeight > 0
        ? Math.min(100, Math.round(
            skillScore * 0.48 +
            similarityScore * 0.22 +
            atsAudit.atsScore * 0.15 +
            atsAudit.impactScore * 0.15
        ))
        : Math.min(100, Math.round(
            similarityScore * 0.55 +
            atsAudit.atsScore * 0.25 +
            atsAudit.impactScore * 0.20
        ));

    let matchGrade = "Early Fit";
    if (matchScore >= 80) matchGrade = "Strong Match";
    else if (matchScore >= 62) matchGrade = "Competitive";
    else if (matchScore >= 42) matchGrade = "Needs Tailoring";

    const missingDomainKeywords = extractMissingDomainKeywords(
        cleanResume,
        cleanJd,
        matchingSkills,
        missingSkills
    );

    const { summary, actionPlan } = buildSuggestions({
        matchScore,
        skillScore,
        atsAudit,
        missingRequired,
        missingPreferred,
        missingDomainKeywords,
        matchingSkills
    });

    const metadata = inferRoleMetadata(cleanJd);

    return {
        matchScore,
        matchGrade,
        breakdown: {
            skillScore,
            similarityScore,
            atsScore: atsAudit.atsScore,
            impactScore: atsAudit.impactScore
        },
        matchingSkills,
        missingSkills,
        missingRequired,
        missingPreferred,
        bonusSkills: bonusSkills.slice(0, 12),
        missingDomainKeywords,
        categoryBreakdown,
        atsAudit,
        suggestions: summary,
        actionPlan,
        metadata,
        aiProvider: "local-nlp"
    };
}

module.exports = {
    analyzeResume,
    SKILL_TAXONOMY
};
