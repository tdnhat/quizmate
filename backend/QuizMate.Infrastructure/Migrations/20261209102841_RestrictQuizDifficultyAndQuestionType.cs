using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RestrictQuizDifficultyAndQuestionType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Older rows: match the allowed values ignoring case and the entity's former kebab-case defaults;
            // anything else becomes the default (Beginner, SingleChoice).
            migrationBuilder.Sql(
                """
                UPDATE "Quizzes" SET "Difficulty" = CASE lower(trim("Difficulty"))
                    WHEN 'intermediate' THEN 'Intermediate'
                    WHEN 'advanced' THEN 'Advanced'
                    ELSE 'Beginner' END
                WHERE "Difficulty" NOT IN ('Beginner', 'Intermediate', 'Advanced');

                UPDATE "Questions" SET "QuestionType" = CASE
                    WHEN lower(replace(replace(trim("QuestionType"), '-', ''), '_', '')) = 'truefalse' THEN 'TrueFalse'
                    ELSE 'SingleChoice' END
                WHERE "QuestionType" NOT IN ('SingleChoice', 'TrueFalse');
                """);

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_difficulty",
                table: "Quizzes",
                sql: "\"Difficulty\" IN ('Beginner', 'Intermediate', 'Advanced')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_question_type",
                table: "Questions",
                sql: "\"QuestionType\" IN ('SingleChoice', 'TrueFalse')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_quizzes_difficulty",
                table: "Quizzes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_questions_question_type",
                table: "Questions");
        }
    }
}
