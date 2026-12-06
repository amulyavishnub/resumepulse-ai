-- Schema for AI-Based Resume Tracker (MySQL 8+ compatible)
-- Note: The backend also automatically initializes an embedded SQLite database
-- (`database/tracker.db`) by default so the app runs immediately with zero setup.

CREATE DATABASE IF NOT EXISTS resume_analyzer;
USE resume_analyzer;

CREATE TABLE IF NOT EXISTS resumes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    target_role VARCHAR(150) DEFAULT '',
    content TEXT NOT NULL,
    file_name VARCHAR(255) DEFAULT '',
    is_default TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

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
);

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
);
