/**
 * Optional LLM enhancement layer.
 * Uses Gemini or OpenAI REST APIs only when an API key is configured
 * in `.env` or passed explicitly in the request headers/body.
 * Falls back silently to the built-in NLP engine otherwise.
 */

function buildPrompt(resumeText, jobDescription, localAnalysis) {
    return `You are an expert technical recruiter and ATS resume coach.
Analyze this resume against the job description. Local NLP found:
- Overall Score: ${localAnalysis.matchScore}%
- Matching Skills: ${localAnalysis.matchingSkills.join(", ") || "None"}
- Missing Skills: ${localAnalysis.missingSkills.join(", ") || "None"}

Return ONLY valid JSON with this exact shape:
{
  "executiveSummary": "2-3 sentence honest recruiter assessment",
  "bulletRewrites": [
    { "before": "original weak/generic bullet or gap", "after": "strong quantified bullet tailored to the JD" }
  ],
  "interviewQuestions": [
    "3 sharp interview questions targeting the candidate's projects or missing skills"
  ]
}

RESUME:
${resumeText.slice(0, 6000)}

JOB DESCRIPTION:
${jobDescription.slice(0, 4000)}`;
}

function safeJsonParse(rawText) {
    const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
    return JSON.parse(cleaned);
}

async function enhanceWithGemini(apiKey, prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.3,
                responseMimeType: "application/json"
            }
        })
    });

    if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${errBody.slice(0, 200)}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty Gemini response");
    return safeJsonParse(text);
}

async function enhanceWithOpenAI(apiKey, prompt) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.3,
            response_format: { type: "json_object" },
            messages: [
                { role: "system", content: "You output strict JSON only." },
                { role: "user", content: prompt }
            ]
        })
    });

    if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`OpenAI API error (${response.status}): ${errBody.slice(0, 200)}`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty OpenAI response");
    return safeJsonParse(text);
}

async function tryEnhanceAnalysis(resumeText, jobDescription, localAnalysis, options = {}) {
    const geminiKey = (options.geminiApiKey || process.env.GEMINI_API_KEY || "").trim();
    const openaiKey = (options.openaiApiKey || process.env.OPENAI_API_KEY || "").trim();

    if (!geminiKey && !openaiKey) {
        return { enhanced: null, provider: "local-nlp", note: null };
    }

    const prompt = buildPrompt(resumeText, jobDescription, localAnalysis);

    if (geminiKey) {
        try {
            const enhanced = await enhanceWithGemini(geminiKey, prompt);
            return { enhanced, provider: "gemini-2.5-flash", note: null };
        } catch (err) {
            console.warn("Gemini enhancement fallback:", err.message);
            if (!openaiKey) {
                return { enhanced: null, provider: "local-nlp", note: err.message };
            }
        }
    }

    if (openaiKey) {
        try {
            const enhanced = await enhanceWithOpenAI(openaiKey, prompt);
            return { enhanced, provider: "openai-gpt-4o-mini", note: null };
        } catch (err) {
            console.warn("OpenAI enhancement fallback:", err.message);
            return { enhanced: null, provider: "local-nlp", note: err.message };
        }
    }

    return { enhanced: null, provider: "local-nlp", note: null };
}

module.exports = {
    tryEnhanceAnalysis
};
