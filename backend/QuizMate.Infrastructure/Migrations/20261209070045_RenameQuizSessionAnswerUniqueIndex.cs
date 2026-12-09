using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RenameQuizSessionAnswerUniqueIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameIndex(
                name: "IX_QuizSessionAnswers_QuizSessionId_ParticipantId_QuestionId",
                table: "QuizSessionAnswers",
                newName: "ux_quiz_session_answers_quiz_session_id_participant_id_question_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameIndex(
                name: "ux_quiz_session_answers_quiz_session_id_participant_id_question_id",
                table: "QuizSessionAnswers",
                newName: "IX_QuizSessionAnswers_QuizSessionId_ParticipantId_QuestionId");
        }
    }
}
