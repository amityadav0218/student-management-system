-- Enterprise Student Management System Schema (MySQL 8.x)
-- Normalized 3NF Relational Schema with Foreign Keys, Check Constraints, and Search Indexes

CREATE DATABASE IF NOT EXISTS student_management_enterprise
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management_enterprise;

-- 1. Departments Table
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(16) NOT NULL,
  name VARCHAR(120) NOT NULL,
  head_of_department VARCHAR(120) NOT NULL,
  building VARCHAR(80) NOT NULL,
  budget DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_departments_code UNIQUE (code),
  CONSTRAINT uq_departments_name UNIQUE (name),
  CONSTRAINT chk_departments_budget CHECK (budget >= 0)
) ENGINE=InnoDB;

-- 2. Courses Table (Many-to-One with Departments)
CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NOT NULL,
  code VARCHAR(20) NOT NULL,
  title VARCHAR(150) NOT NULL,
  credits TINYINT UNSIGNED NOT NULL,
  max_capacity SMALLINT UNSIGNED NOT NULL DEFAULT 40,
  level ENUM('Undergraduate', 'Graduate', 'Doctorate') NOT NULL DEFAULT 'Undergraduate',
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_courses_code UNIQUE (code),
  CONSTRAINT fk_courses_department FOREIGN KEY (department_id)
    REFERENCES departments(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_courses_credits CHECK (credits BETWEEN 1 AND 12),
  CONSTRAINT chk_courses_capacity CHECK (max_capacity BETWEEN 1 AND 500),
  INDEX idx_courses_department (department_id),
  INDEX idx_courses_level_active (level, is_active),
  INDEX idx_courses_title (title)
) ENGINE=InnoDB;

-- 3. Students Table (Many-to-One with Departments)
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_number VARCHAR(24) NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender ENUM('Male', 'Female', 'Non-Binary', 'Prefer Not to Say') NOT NULL DEFAULT 'Prefer Not to Say',
  department_id INT UNSIGNED NOT NULL,
  enrollment_year SMALLINT UNSIGNED NOT NULL,
  status ENUM('Active', 'On Leave', 'Graduated', 'Suspended') NOT NULL DEFAULT 'Active',
  gpa DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
  address VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_students_number UNIQUE (student_number),
  CONSTRAINT uq_students_email UNIQUE (email),
  CONSTRAINT fk_students_department FOREIGN KEY (department_id)
    REFERENCES departments(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_students_gpa CHECK (gpa >= 0.00 AND gpa <= 4.00),
  CONSTRAINT chk_students_year CHECK (enrollment_year BETWEEN 1990 AND 2100),
  INDEX idx_students_department (department_id),
  INDEX idx_students_status (status),
  INDEX idx_students_year (enrollment_year),
  INDEX idx_students_name (last_name, first_name),
  INDEX idx_students_gpa (gpa)
) ENGINE=InnoDB;

-- 4. Guardians Table (One-to-Many Dependent Child of Students, ON DELETE CASCADE)
CREATE TABLE IF NOT EXISTS guardians (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  relationship ENUM('Parent', 'Legal Guardian', 'Spouse', 'Sibling', 'Other') NOT NULL DEFAULT 'Parent',
  phone VARCHAR(25) NOT NULL,
  email VARCHAR(160) NULL,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_guardians_student FOREIGN KEY (student_id)
    REFERENCES students(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  INDEX idx_guardians_student (student_id)
) ENGINE=InnoDB;

-- 5. Enrollments Table (Associative / Junction Entity: Students <-> Courses)
CREATE TABLE IF NOT EXISTS enrollments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  semester ENUM('Fall', 'Spring', 'Summer') NOT NULL,
  academic_year SMALLINT UNSIGNED NOT NULL,
  status ENUM('Enrolled', 'Completed', 'Dropped', 'Waitlisted') NOT NULL DEFAULT 'Enrolled',
  grade ENUM('A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F', 'W', 'IP') NOT NULL DEFAULT 'IP',
  enrolled_at DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_enrollments_unique_term UNIQUE (student_id, course_id, semester, academic_year),
  CONSTRAINT fk_enrollments_student FOREIGN KEY (student_id)
    REFERENCES students(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id)
    REFERENCES courses(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_enrollments_year CHECK (academic_year BETWEEN 1990 AND 2100),
  INDEX idx_enrollments_student (student_id),
  INDEX idx_enrollments_course (course_id),
  INDEX idx_enrollments_term (academic_year, semester),
  INDEX idx_enrollments_status (status)
) ENGINE=InnoDB;

-- 6. Audit Logs Table (Enterprise Activity Tracking)
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  entity_type ENUM('DEPARTMENT', 'COURSE', 'STUDENT', 'ENROLLMENT') NOT NULL,
  entity_id INT UNSIGNED NOT NULL,
  action ENUM('CREATE', 'UPDATE', 'DELETE') NOT NULL,
  summary VARCHAR(255) NOT NULL,
  details JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at DESC)
) ENGINE=InnoDB;
