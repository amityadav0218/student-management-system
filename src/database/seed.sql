USE student_management_enterprise;

-- Seed Departments
INSERT INTO departments (code, name, head_of_department, building, budget) VALUES
  ('CS', 'Computer Science & Engineering', 'Dr. Eleanor Vance', 'Turing Hall', 2450000.00),
  ('EE', 'Electrical & Systems Engineering', 'Dr. Marcus Sterling', 'Maxwell Center', 1890000.00),
  ('BA', 'Business Administration', 'Dr. Clara Chen', 'Wharton Pavilion', 1620000.00),
  ('BIO', 'Biomedical Sciences', 'Dr. Julian Patel', 'Franklin Labs', 2100000.00),
  ('MATH', 'Applied Mathematics', 'Dr. Sofia Alvarez', 'Gauss Building', 1150000.00);

-- Seed Courses
INSERT INTO courses (department_id, code, title, credits, max_capacity, level, description, is_active) VALUES
  (1, 'CS-101', 'Algorithms & Data Structures', 4, 60, 'Undergraduate', 'Core algorithmic problem solving, trees, graphs, and complexity analysis.', TRUE),
  (1, 'CS-304', 'Distributed Systems Architecture', 4, 35, 'Undergraduate', 'Consensus protocols, fault tolerance, replication, and microservices.', TRUE),
  (1, 'CS-510', 'Machine Learning Foundations', 3, 30, 'Graduate', 'Statistical learning theory, optimization, and deep neural networks.', TRUE),
  (2, 'EE-210', 'Digital Signal Processing', 4, 40, 'Undergraduate', 'Discrete-time signals, FFT algorithms, and digital filter design.', TRUE),
  (2, 'EE-540', 'Embedded Real-Time Systems', 3, 25, 'Graduate', 'RTOS scheduling, hardware interfacing, and safety-critical firmware.', TRUE),
  (3, 'BA-201', 'Corporate Finance & Valuation', 3, 50, 'Undergraduate', 'Capital budgeting, risk pricing, and financial statement modeling.', TRUE),
  (3, 'BA-615', 'Enterprise Operations Strategy', 3, 30, 'Graduate', 'Global supply chains, lean systems, and analytics-driven operations.', TRUE),
  (4, 'BIO-150', 'Molecular Cell Biology', 4, 45, 'Undergraduate', 'Cellular energetics, gene expression, and signaling pathways.', TRUE),
  (5, 'MATH-240', 'Linear Algebra & Optimization', 4, 55, 'Undergraduate', 'Vector spaces, eigenvalues, SVD, and convex optimization.', TRUE);

-- Seed Students
INSERT INTO students (student_number, first_name, last_name, email, phone, date_of_birth, gender, department_id, enrollment_year, status, gpa, address) VALUES
  ('STU-2024-001', 'Aarav', 'Sharma', 'aarav.sharma@university.edu', '+1-555-0101', '2004-03-15', 'Male', 1, 2024, 'Active', 3.88, '420 University Ave, Apt 4B'),
  ('STU-2024-002', 'Maya', 'Lin', 'maya.lin@university.edu', '+1-555-0102', '2003-11-22', 'Female', 1, 2023, 'Active', 3.94, '118 Oakridge St'),
  ('STU-2023-003', 'Liam', 'OConnor', 'liam.oconnor@university.edu', '+1-555-0103', '2002-07-09', 'Male', 2, 2022, 'Active', 3.45, '77 Elm Crescent'),
  ('STU-2025-004', 'Priya', 'Nair', 'priya.nair@university.edu', '+1-555-0104', '2005-01-30', 'Female', 4, 2025, 'Active', 3.76, '910 Cedar Blvd'),
  ('STU-2022-005', 'Daniel', 'Kim', 'daniel.kim@university.edu', '+1-555-0105', '2001-09-14', 'Male', 3, 2021, 'Graduated', 3.68, '33 Harbor View Dr'),
  ('STU-2024-006', 'Elena', 'Rostova', 'elena.rostova@university.edu', '+1-555-0106', '2003-05-19', 'Female', 5, 2023, 'Active', 3.91, '204 Maple Terrace'),
  ('STU-2023-007', 'Noah', 'Bennett', 'noah.bennett@university.edu', '+1-555-0107', '2002-12-03', 'Male', 1, 2023, 'On Leave', 3.12, '550 Pinehurst Rd'),
  ('STU-2025-008', 'Zara', 'Al-Mansoor', 'zara.almansoor@university.edu', '+1-555-0108', '2004-08-27', 'Female', 2, 2024, 'Active', 3.62, '88 Beacon Hill');

-- Seed Guardians
INSERT INTO guardians (student_id, full_name, relationship, phone, email, is_primary) VALUES
  (1, 'Rajesh Sharma', 'Parent', '+1-555-0201', 'rajesh.sharma@example.com', TRUE),
  (2, 'Wei Lin', 'Parent', '+1-555-0202', 'wei.lin@example.com', TRUE),
  (3, 'Siobhan OConnor', 'Parent', '+1-555-0203', 'siobhan.oconnor@example.com', TRUE),
  (4, 'Meera Nair', 'Parent', '+1-555-0204', 'meera.nair@example.com', TRUE),
  (5, 'Grace Kim', 'Spouse', '+1-555-0205', 'grace.kim@example.com', TRUE),
  (6, 'Viktor Rostov', 'Parent', '+1-555-0206', 'viktor.rostov@example.com', TRUE),
  (7, 'Laura Bennett', 'Legal Guardian', '+1-555-0207', 'laura.bennett@example.com', TRUE),
  (8, 'Tariq Al-Mansoor', 'Parent', '+1-555-0208', 'tariq.almansoor@example.com', TRUE);

-- Seed Enrollments
INSERT INTO enrollments (student_id, course_id, semester, academic_year, status, grade, enrolled_at) VALUES
  (1, 1, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-25'),
  (1, 9, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-25'),
  (2, 2, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-24'),
  (2, 3, 'Spring', 2026, 'Completed', 'A', '2026-01-14'),
  (3, 4, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-26'),
  (4, 8, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-27'),
  (5, 6, 'Spring', 2025, 'Completed', 'A-', '2025-01-12'),
  (6, 9, 'Spring', 2026, 'Completed', 'A', '2026-01-15'),
  (6, 1, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-26'),
  (8, 4, 'Fall', 2026, 'Enrolled', 'IP', '2026-08-28');

-- Seed Initial Audit Logs
INSERT INTO audit_logs (entity_type, entity_id, action, summary) VALUES
  ('DEPARTMENT', 1, 'CREATE', 'Initialized department CS - Computer Science & Engineering'),
  ('STUDENT', 1, 'CREATE', 'Enrolled student STU-2024-001 (Aarav Sharma)'),
  ('COURSE', 1, 'CREATE', 'Published course CS-101 (Algorithms & Data Structures)'),
  ('ENROLLMENT', 1, 'CREATE', 'Registered STU-2024-001 into CS-101 for Fall 2026');
