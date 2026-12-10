using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class StoreTagsAsArrayAndDropDerivedColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Tags were a comma-separated string; empty entries were dropped when read.
            migrationBuilder.Sql("""
                ALTER TABLE "Quizzes"
                    ALTER COLUMN "Tags" TYPE text[]
                    USING array_remove(string_to_array("Tags", ','), '');
                """);

            // The application now computes these values from their source rows.
            migrationBuilder.DropColumn(name: "QuestionCount", table: "Quizzes");
            migrationBuilder.DropColumn(name: "Rating", table: "Quizzes");
            migrationBuilder.DropColumn(name: "Completions", table: "Quizzes");
            migrationBuilder.DropColumn(name: "Score", table: "QuizSessionParticipants");
            migrationBuilder.DropColumn(name: "PassRate", table: "Results");

            // Clear values the new check constraints reject.
            migrationBuilder.Sql("""
                UPDATE "Quizzes" SET "TimeMinutes" = NULL WHERE "TimeMinutes" < 0;
                UPDATE "Results" SET "TimeTaken" = 0 WHERE "TimeTaken" < 0;
                """);

            migrationBuilder.DropForeignKey(
                name: "FK_SavedQuizzes_AspNetUsers_AppUserId",
                table: "SavedQuizzes");

            migrationBuilder.AddForeignKey(
                name: "FK_SavedQuizzes_AspNetUsers_AppUserId",
                table: "SavedQuizzes",
                column: "AppUserId",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_tags",
                table: "Quizzes",
                column: "Tags")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_time_minutes",
                table: "Quizzes",
                sql: "\"TimeMinutes\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_results_answer_counts",
                table: "Results",
                sql: "\"CorrectAnswersCount\" >= 0 AND \"IncorrectAnswersCount\" >= 0 AND \"UnansweredCount\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_results_max_score",
                table: "Results",
                sql: "\"MaxScore\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_results_score",
                table: "Results",
                sql: "\"Score\" BETWEEN 0 AND \"MaxScore\"");

            migrationBuilder.AddCheckConstraint(
                name: "ck_results_time_taken",
                table: "Results",
                sql: "\"TimeTaken\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_result_answers_earned_points",
                table: "ResultAnswers",
                sql: "\"EarnedPoints\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_sessions_current_question_index",
                table: "QuizSessions",
                sql: "\"CurrentQuestionIndex\" >= -1");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_session_answers_points_earned",
                table: "QuizSessionAnswers",
                sql: "\"PointsEarned\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_session_answers_time_taken",
                table: "QuizSessionAnswers",
                sql: "\"TimeTaken\" >= INTERVAL '0'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(name: "ck_quiz_session_answers_time_taken", table: "QuizSessionAnswers");
            migrationBuilder.DropCheckConstraint(name: "ck_quiz_session_answers_points_earned", table: "QuizSessionAnswers");
            migrationBuilder.DropCheckConstraint(name: "ck_quiz_sessions_current_question_index", table: "QuizSessions");
            migrationBuilder.DropCheckConstraint(name: "ck_result_answers_earned_points", table: "ResultAnswers");
            migrationBuilder.DropCheckConstraint(name: "ck_results_time_taken", table: "Results");
            migrationBuilder.DropCheckConstraint(name: "ck_results_score", table: "Results");
            migrationBuilder.DropCheckConstraint(name: "ck_results_max_score", table: "Results");
            migrationBuilder.DropCheckConstraint(name: "ck_results_answer_counts", table: "Results");
            migrationBuilder.DropCheckConstraint(name: "ck_quizzes_time_minutes", table: "Quizzes");

            migrationBuilder.DropIndex(name: "ix_quizzes_tags", table: "Quizzes");

            migrationBuilder.DropForeignKey(
                name: "FK_SavedQuizzes_AspNetUsers_AppUserId",
                table: "SavedQuizzes");

            migrationBuilder.AddForeignKey(
                name: "FK_SavedQuizzes_AspNetUsers_AppUserId",
                table: "SavedQuizzes",
                column: "AppUserId",
                principalTable: "AspNetUsers",
                principalColumn: "Id");

            migrationBuilder.AddColumn<int>(name: "QuestionCount", table: "Quizzes", type: "integer", nullable: false, defaultValue: 0);
            migrationBuilder.AddColumn<double>(name: "Rating", table: "Quizzes", type: "double precision", nullable: false, defaultValue: 0.0);
            migrationBuilder.AddColumn<int>(name: "Completions", table: "Quizzes", type: "integer", nullable: false, defaultValue: 0);
            migrationBuilder.AddColumn<int>(name: "Score", table: "QuizSessionParticipants", type: "integer", nullable: false, defaultValue: 0);
            migrationBuilder.AddColumn<double>(name: "PassRate", table: "Results", type: "double precision", nullable: false, defaultValue: 0.0);

            migrationBuilder.Sql("""
                UPDATE "Quizzes" AS q
                SET "QuestionCount" = (SELECT count(*) FROM "Questions" WHERE "QuizId" = q."Id"),
                    "Completions" = (SELECT count(*) FROM "Results" WHERE "QuizId" = q."Id"),
                    "Rating" = COALESCE((SELECT avg(r.rating) FROM quiz_reviews AS r WHERE r.quiz_id = q."Id"), 0);

                UPDATE "QuizSessionParticipants" AS p
                SET "Score" = COALESCE(
                    (SELECT sum(a."PointsEarned") FROM "QuizSessionAnswers" AS a WHERE a."ParticipantId" = p."Id"),
                    0);

                UPDATE "Results"
                SET "PassRate" = CASE WHEN "MaxScore" > 0 THEN "Score"::double precision / "MaxScore" ELSE 0 END;
                """);

            migrationBuilder.Sql("""
                ALTER TABLE "Quizzes"
                    ALTER COLUMN "Tags" TYPE text
                    USING array_to_string("Tags", ',');
                """);
        }
    }
}
