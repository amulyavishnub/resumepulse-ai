const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

async function extractTextFromFile(file) {
    if (!file || !file.buffer) {
        throw new Error("No file uploaded.");
    }

    const ext = path.extname(file.originalname || "").toLowerCase();

    if (ext === ".pdf" || file.mimetype === "application/pdf") {
        const parsed = await pdfParse(file.buffer);
        const text = (parsed.text || "").replace(/\r\n/g, "\n").trim();
        if (!text) {
            throw new Error("Could not extract readable text from this PDF (it may be a scanned image). Please paste text instead.");
        }
        return text;
    }

    if (ext === ".docx" || file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        const text = (result.value || "").replace(/\r\n/g, "\n").trim();
        if (!text) {
            throw new Error("The DOCX file appears empty.");
        }
        return text;
    }

    if (ext === ".txt" || ext === ".md" || (file.mimetype && file.mimetype.startsWith("text/"))) {
        const text = file.buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
        if (!text) {
            throw new Error("The uploaded text file is empty.");
        }
        return text;
    }

    throw new Error(`Unsupported file type "${ext || file.mimetype}". Please upload PDF, DOCX, TXT, or MD.`);
}

module.exports = {
    extractTextFromFile
};
