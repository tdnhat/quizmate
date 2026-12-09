using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CascadeQuizDependents : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_QuizSessions_Quizzes_QuizId",
                table: "QuizSessions");

            migrationBuilder.DropForeignKey(
                name: "FK_ResultAnswers_Results_ResultId",
                table: "ResultAnswers");

            migrationBuilder.DropForeignKey(
                name: "FK_SavedQuizzes_Quizzes_QuizId",
                table: "SavedQuizzes");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessions_Quizzes_QuizId",
                table: "QuizSessions",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ResultAnswers_Results_ResultId",
                table: "ResultAnswers",
                column: "ResultId",
                principalTable: "Results",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_SavedQuizzes_Quizzes_QuizId",
                table: "SavedQuizzes",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_QuizSessions_Quizzes_QuizId",
                table: "QuizSessions");

            migrationBuilder.DropForeignKey(
                name: "FK_ResultAnswers_Results_ResultId",
                table: "ResultAnswers");

            migrationBuilder.DropForeignKey(
                name: "FK_SavedQuizzes_Quizzes_QuizId",
                table: "SavedQuizzes");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessions_Quizzes_QuizId",
                table: "QuizSessions",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ResultAnswers_Results_ResultId",
                table: "ResultAnswers",
                column: "ResultId",
                principalTable: "Results",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_SavedQuizzes_Quizzes_QuizId",
                table: "SavedQuizzes",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id");
        }
    }
}
