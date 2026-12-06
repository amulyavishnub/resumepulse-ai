const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, ".env") });

const DB_CLIENT = (process.env.DB_CLIENT || "sqlite").toLowerCase();
const SQLITE_PATH = process.env.DB_SQLITE_PATH
    ? path.resolve(__dirname, process.env.DB_SQLITE_PATH)
    : path.resolve(__dirname, "..", "database", "tracker.db");

let mode = "sqlite";
let sqliteDb = null;
let mysqlPool = null;
let initPromise = null;

function initSqlite() {
    const { DatabaseSync } = require("node:sqlite");
    fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
    sqliteDb = new DatabaseSync(SQLITE_PATH);
    sqliteDb.exec("PRAGMA journal_mode = WAL;");
    sqliteDb.exec("PRAGMA foreign_keys = ON;");

    sqliteDb.exec(`
        CREATE TABLE IF NOT EXISTS resumes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            target_role TEXT DEFAULT '',
            content TEXT NOT NULL,
            file_name TEXT DEFAULT '',
            is_default INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            resume_id INTEGER NULL,
            job_title TEXT DEFAULT '',
            company TEXT DEFAULT '',
            resume TEXT NOT NULL,
            job_description TEXT NOT NULL,
            match_score INTEGER NOT NULL,
            skill_score INTEGER DEFAULT 0,
            similarity_score INTEGER DEFAULT 0,
            ats_score INTEGER DEFAULT 0,
            impact_score INTEGER DEFAULT 0,
            matching_skills TEXT DEFAULT '',
            missing_skills TEXT DEFAULT '',
            bonus_skills TEXT DEFAULT '',
            suggestions TEXT DEFAULT '',
            analysis_json TEXT DEFAULT '',
            ai_provider TEXT DEFAULT 'local-nlp',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            analysis_id INTEGER NULL,
            resume_id INTEGER NULL,
            company TEXT NOT NULL,
            role_title TEXT NOT NULL,
            job_url TEXT DEFAULT '',
            location TEXT DEFAULT '',
            salary_range TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'Saved',
            match_score INTEGER DEFAULT 0,
            applied_date TEXT NULL,
            follow_up_date TEXT NULL,
            notes TEXT DEFAULT '',
            prep_checklist TEXT DEFAULT '[]',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (analysis_id) REFERENCES analyses(id) ON DELETE SET NULL,
            FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
        );
    `);

    mode = "sqlite";
    console.log(`✅ SQLite database ready at ${SQLITE_PATH}`);
}

async function initMysql() {
    const mysql = require("mysql2/promise");
    const host = process.env.DB_HOST || "localhost";
    const user = process.env.DB_USER || "root";
    const password = process.env.DB_PASSWORD || "";
    const database = process.env.DB_NAME || "resume_analyzer";

    const bootstrapConn = await mysql.createConnection({ host, user, password });
    await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    await bootstrapConn.end();

    mysqlPool = mysql.createPool({
        host,
        user,
        password,
        database,
        waitForConnections: true,
        connectionLimit: 10
    });

    await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS resumes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(150) NOT NULL,
            target_role VARCHAR(150) DEFAULT '',
            content TEXT NOT NULL,
            file_name VARCHAR(255) DEFAULT '',
            is_default TINYINT(1) DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS analyses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            resume_id INT NULL,
            job_title VARCHAR(180) DEFAULT '',
            company VARCHAR(150) DEFAULT '',
            resume TEXT NOT NULL,
            job_description TEXT NOT NULL,
            match_score INT NOT NULL,
            skill_score INT DEFAULT 0,
            similarity_score INT DEFAULT 0,
            ats_score INT DEFAULT 0,
            impact_score INT DEFAULT 0,
            matching_skills TEXT,
            missing_skills TEXT,
            bonus_skills TEXT,
            suggestions TEXT,
            analysis_json LONGTEXT,
            ai_provider VARCHAR(40) DEFAULT 'local-nlp',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
        )
    `);

    // Ensure legacy MySQL tables from v1 get any missing columns cleanly
    const extraColumns = [
        ["resume_id", "INT NULL"],
        ["job_title", "VARCHAR(180) DEFAULT ''"],
        ["company", "VARCHAR(150) DEFAULT ''"],
        ["skill_score", "INT DEFAULT 0"],
        ["similarity_score", "INT DEFAULT 0"],
        ["ats_score", "INT DEFAULT 0"],
        ["impact_score", "INT DEFAULT 0"],
        ["bonus_skills", "TEXT"],
        ["analysis_json", "LONGTEXT"],
        ["ai_provider", "VARCHAR(40) DEFAULT 'local-nlp'"]
    ];
    for (const [col, def] of extraColumns) {
        try {
            await mysqlPool.query(`ALTER TABLE analyses ADD COLUMN ${col} ${def}`);
        } catch (err) {
            if (err.code !== "ER_DUP_FIELDNAME") {
                console.warn(`MySQL migration note for ${col}:`, err.message);
            }
        }
    }

    await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS applications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            analysis_id INT NULL,
            resume_id INT NULL,
            company VARCHAR(150) NOT NULL,
            role_title VARCHAR(180) NOT NULL,
            job_url VARCHAR(500) DEFAULT '',
            location VARCHAR(150) DEFAULT '',
            salary_range VARCHAR(120) DEFAULT '',
            status VARCHAR(40) NOT NULL DEFAULT 'Saved',
            match_score INT DEFAULT 0,
            applied_date DATE NULL,
            follow_up_date DATE NULL,
            notes TEXT,
            prep_checklist TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (analysis_id) REFERENCES analyses(id) ON DELETE SET NULL,
            FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
        )
    `);

    mode = "mysql";
    console.log(`✅ MySQL database ready (${host}/${database})`);
}

async function initDb() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
        if (DB_CLIENT === "mysql") {
            try {
                await initMysql();
                return;
            } catch (err) {
                console.warn("⚠️ MySQL unavailable, falling back to built-in SQLite:", err.message);
            }
        }
        initSqlite();
    })();
    return initPromise;
}

async function all(sql, params = []) {
    await initDb();
    if (mode === "mysql") {
        const [rows] = await mysqlPool.execute(sql, params);
        return rows;
    }
    const stmt = sqliteDb.prepare(sql);
    return stmt.all(...params);
}

async function get(sql, params = []) {
    await initDb();
    if (mode === "mysql") {
        const [rows] = await mysqlPool.execute(sql, params);
        return rows[0] || null;
    }
    const stmt = sqliteDb.prepare(sql);
    return stmt.get(...params) || null;
}

async function run(sql, params = []) {
    await initDb();
    if (mode === "mysql") {
        const [result] = await mysqlPool.execute(sql, params);
        return {
            insertId: result.insertId,
            changes: result.affectedRows
        };
    }
    const stmt = sqliteDb.prepare(sql);
    const result = stmt.run(...params);
    return {
        insertId: Number(result.lastInsertRowid),
        changes: result.changes
    };
}

function getDbInfo() {
    return {
        mode,
        sqlitePath: mode === "sqlite" ? SQLITE_PATH : null
    };
}

module.exports = {
    initDb,
    all,
    get,
    run,
    getDbInfo
};
