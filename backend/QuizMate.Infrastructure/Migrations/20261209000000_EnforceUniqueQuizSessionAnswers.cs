using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class EnforceUniqueQuizSessionAnswers : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_QuizSessionAnswers_QuizSessionId_ParticipantId_QuestionId",
                table: "QuizSessionAnswers",
                columns: new[] { "QuizSessionId", "ParticipantId", "QuestionId" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_QuizSessionAnswers_QuizSessionId_ParticipantId_QuestionId",
                table: "QuizSessionAnswers");
        }
    }
}
