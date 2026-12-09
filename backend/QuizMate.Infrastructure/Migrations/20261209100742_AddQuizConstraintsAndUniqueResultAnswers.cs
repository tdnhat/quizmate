using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddQuizConstraintsAndUniqueResultAnswers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Bring rows written before the entities checked these rules within them, so the constraints apply.
            // Over-long text is cut to the limit; out-of-range numbers move to the nearest allowed value.
            migrationBuilder.Sql(
                """
                UPDATE "Quizzes" SET "Title" = left("Title", 200) WHERE length("Title") > 200;
                UPDATE "Quizzes" SET "PassingScore" = LEAST(GREATEST("PassingScore", 0), 100)
                WHERE "PassingScore" NOT BETWEEN 0 AND 100;
                UPDATE "Categories" SET "Name" = left("Name", 100) WHERE length("Name") > 100;
                UPDATE "Categories" SET "Description" = left("Description", 1000) WHERE length("Description") > 1000;
                UPDATE "Questions" SET "Points" = 1 WHERE "Points" < 1;
                UPDATE "QuizSessions" SET "Status" = 'Completed' WHERE "Status" NOT IN ('Waiting', 'Active', 'Completed');
                """);

            // A repeated answer to the same question in one attempt keeps the first; the stored score is left
            // as it was graded.
            migrationBuilder.Sql(
                """
                DELETE FROM "ResultAnswers" AS later
                USING "ResultAnswers" AS earlier
                WHERE later."ResultId" = earlier."ResultId"
                  AND later."QuestionId" = earlier."QuestionId"
                  AND later."Id" > earlier."Id";
                """);

            migrationBuilder.DropIndex(
                name: "IX_ResultAnswers_ResultId",
                table: "ResultAnswers");

            migrationBuilder.AlterColumn<string>(
                name: "Title",
                table: "Quizzes",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Name",
                table: "Categories",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "Categories",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "ux_result_answers_result_id_question_id",
                table: "ResultAnswers",
                columns: new[] { "ResultId", "QuestionId" },
                unique: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_passing_score",
                table: "Quizzes",
                sql: "\"PassingScore\" BETWEEN 0 AND 100");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_sessions_status",
                table: "QuizSessions",
                sql: "\"Status\" IN ('Waiting', 'Active', 'Completed')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_points",
                table: "Questions",
                sql: "\"Points\" >= 1");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ux_result_answers_result_id_question_id",
                table: "ResultAnswers");

            migrationBuilder.DropCheckConstraint(
                name: "ck_quizzes_passing_score",
                table: "Quizzes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_quiz_sessions_status",
                table: "QuizSessions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_questions_points",
                table: "Questions");

            migrationBuilder.AlterColumn<string>(
                name: "Title",
                table: "Quizzes",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(200)",
                oldMaxLength: 200);

            migrationBuilder.AlterColumn<string>(
                name: "Name",
                table: "Categories",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "Categories",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(1000)",
                oldMaxLength: 1000,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ResultAnswers_ResultId",
                table: "ResultAnswers",
                column: "ResultId");
        }
    }
}
