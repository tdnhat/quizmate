using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class DeferGradedAnswerForeignKeys : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // A quiz delete cascades along separate paths to questions and to graded answers.
            // Check the references after both paths finish. Removing a referenced question alone still fails.
            migrationBuilder.Sql(
                """
                ALTER TABLE "ResultAnswers"
                    ALTER CONSTRAINT "FK_ResultAnswers_Questions_QuestionId" DEFERRABLE INITIALLY DEFERRED,
                    ALTER CONSTRAINT "FK_ResultAnswers_Answers_AnswerId" DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE "QuizSessionAnswers"
                    ALTER CONSTRAINT "FK_QuizSessionAnswers_Questions_QuestionId" DEFERRABLE INITIALLY DEFERRED,
                    ALTER CONSTRAINT "FK_QuizSessionAnswers_Answers_AnswerId" DEFERRABLE INITIALLY DEFERRED;
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                ALTER TABLE "ResultAnswers"
                    ALTER CONSTRAINT "FK_ResultAnswers_Questions_QuestionId" NOT DEFERRABLE,
                    ALTER CONSTRAINT "FK_ResultAnswers_Answers_AnswerId" NOT DEFERRABLE;
                ALTER TABLE "QuizSessionAnswers"
                    ALTER CONSTRAINT "FK_QuizSessionAnswers_Questions_QuestionId" NOT DEFERRABLE,
                    ALTER CONSTRAINT "FK_QuizSessionAnswers_Answers_AnswerId" NOT DEFERRABLE;
                """);
        }
    }
}
