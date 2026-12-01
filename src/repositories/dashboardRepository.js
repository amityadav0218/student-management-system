const { query } = require('../config/db');

async function getSummary() {
  const [kpis] = await query(`
    SELECT
      (SELECT COUNT(*) FROM students) AS total_students,
      (SELECT COUNT(*) FROM students WHERE status = 'Active') AS active_students,
      (SELECT ROUND(COALESCE(AVG(gpa), 0), 2) FROM students) AS average_gpa,
      (SELECT COUNT(*) FROM courses) AS total_courses,
      (SELECT COUNT(*) FROM courses WHERE is_active = 1) AS active_courses,
      (SELECT COUNT(*) FROM departments) AS total_departments,
      (SELECT COUNT(*) FROM enrollments) AS total_enrollments,
      (SELECT COUNT(*) FROM enrollments WHERE status = 'Enrolled') AS active_enrollments
  `);

  const departmentBreakdown = await query(`
    SELECT
      d.id,
      d.code,
      d.name,
      COUNT(DISTINCT s.id) AS student_count,
      COUNT(DISTINCT c.id) AS course_count,
      ROUND(COALESCE(AVG(s.gpa), 0), 2) AS avg_gpa
    FROM departments d
    LEFT JOIN students s ON s.department_id = d.id
    LEFT JOIN courses c ON c.department_id = d.id
    GROUP BY d.id, d.code, d.name
    ORDER BY student_count DESC, d.name ASC
  `);

  const statusBreakdown = await query(`
    SELECT status, COUNT(*) AS count
    FROM students
    GROUP BY status
    ORDER BY count DESC
  `);

  const recentAudit = await query(`
    SELECT id, entity_type, entity_id, action, summary, created_at
    FROM audit_logs
    ORDER BY created_at DESC, id DESC
    LIMIT 8
  `);

  return {
    kpis,
    departmentBreakdown,
    statusBreakdown,
    recentAudit,
  };
}

module.exports = {
  getSummary,
};
