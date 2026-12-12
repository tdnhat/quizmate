using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class SeedEmptyCurriculums : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Only bootstrap untouched catalogs. Let PostgreSQL allocate IDs.
            migrationBuilder.Sql("""
                WITH levels AS (
                    SELECT c.id AS curriculum_id, c.code AS catalog, n,
                           CASE WHEN c.code = 'GENERAL' THEN 'HigherEd'
                                WHEN n <= 5 THEN 'Primary'
                                WHEN n <= 9 AND c.code = 'VN-MOET' THEN 'LowerSecondary'
                                WHEN n <= 8 THEN 'LowerSecondary'
                                ELSE 'UpperSecondary' END AS stage,
                           CASE WHEN c.code = 'GENERAL' THEN 'Higher Education'
                                ELSE 'Grade ' || n END AS label
                    FROM curriculum c
                    CROSS JOIN LATERAL generate_series(1, CASE WHEN c.code = 'GENERAL' THEN 1 ELSE 12 END) AS levels(n)
                    WHERE c.code IN ('VN-MOET', 'US-K12', 'GENERAL') AND c.is_active
                      AND NOT EXISTS (SELECT 1 FROM grade g WHERE g.curriculum_id = c.id)
                ), added AS (
                    INSERT INTO grade (curriculum_id, education_stage, code, name, slug, display_order, is_active, created_at)
                    SELECT curriculum_id, stage, CASE WHEN catalog = 'GENERAL' THEN 'HE' ELSE 'G' || n END,
                           label, lower(replace(label, ' ', '-')), n, true, TIMESTAMPTZ '2026-12-12 12:00:00+00'
                    FROM levels
                    RETURNING id, curriculum_id, name, slug
                )
                INSERT INTO subject (grade_id, name, slug, color_preset, display_order, is_featured, is_active, created_at)
                SELECT g.id, s.title || ' - ' || g.name || ' (' || c.code || ')',
                       s.slug || '-' || g.slug || '-' || lower(c.code), s.color, s.sort_order,
                       false, true, TIMESTAMPTZ '2026-12-12 12:00:00+00'
                FROM added g
                JOIN curriculum c ON c.id = g.curriculum_id
                CROSS JOIN (VALUES ('Mathematics', 'mathematics', 'blue', 1),
                                   ('English', 'english', 'green', 2)) AS s(title, slug, color, sort_order);
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Restrictive foreign keys abort rollback if these records are already in use.
            migrationBuilder.Sql("""
                DELETE FROM subject s USING grade g
                WHERE s.grade_id = g.id AND s.created_at = TIMESTAMPTZ '2026-12-12 12:00:00+00'
                  AND g.created_at = s.created_at AND s.updated_at IS NULL
                  AND NOT EXISTS (SELECT 1 FROM classroom c WHERE c.subject_id = s.id)
                  AND EXISTS (
                      SELECT 1 FROM curriculum c
                      WHERE c.id = g.curriculum_id
                        AND s.slug IN ('mathematics-' || g.slug || '-' || lower(c.code),
                                       'english-' || g.slug || '-' || lower(c.code))
                  );
                DELETE FROM grade g
                WHERE g.created_at = TIMESTAMPTZ '2026-12-12 12:00:00+00' AND g.updated_at IS NULL
                  AND NOT EXISTS (SELECT 1 FROM classroom c WHERE c.grade_id = g.id)
                  AND NOT EXISTS (SELECT 1 FROM student_profile p WHERE p.grade_id = g.id)
                  AND NOT EXISTS (SELECT 1 FROM subject s WHERE s.grade_id = g.id);
                """);
        }
    }
}
