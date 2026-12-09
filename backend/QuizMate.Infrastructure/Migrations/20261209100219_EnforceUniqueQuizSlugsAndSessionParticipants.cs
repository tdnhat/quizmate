using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class EnforceUniqueQuizSlugsAndSessionParticipants : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Before the constraints. Quizzes sharing a slug keep it on the oldest; later ones get their id
            // appended, as EnforceUniqueSavedQuizzesAndCategorySlugs did for categories.
            migrationBuilder.Sql(
                """
                UPDATE "Quizzes" AS later
                SET "Slug" = later."Slug" || '-' || later."Id"
                WHERE EXISTS (
                    SELECT 1 FROM "Quizzes" AS earlier
                    WHERE earlier."Slug" = later."Slug" AND earlier."Id" < later."Id");
                """);

            // A user joined twice by racing joins keeps the participant with the higher score (the older one on
            // a tie); the other one's answers go with it through the cascade.
            migrationBuilder.Sql(
                """
                DELETE FROM "QuizSessionParticipants" AS duplicate
                USING "QuizSessionParticipants" AS kept
                WHERE duplicate."QuizSessionId" = kept."QuizSessionId"
                  AND duplicate."UserId" = kept."UserId"
                  AND (duplicate."Score" < kept."Score"
                       OR (duplicate."Score" = kept."Score" AND duplicate."Id" > kept."Id"));
                """);

            // Answers whose session no longer exists cannot satisfy the new foreign key.
            migrationBuilder.Sql(
                """
                DELETE FROM "QuizSessionAnswers" AS answer
                WHERE NOT EXISTS (
                    SELECT 1 FROM "QuizSessions" AS session WHERE session."Id" = answer."QuizSessionId");
                """);

            migrationBuilder.DropIndex(
                name: "IX_QuizSessionParticipants_QuizSessionId",
                table: "QuizSessionParticipants");

            migrationBuilder.RenameIndex(
                name: "IX_QuizSessions_JoinCode",
                table: "QuizSessions",
                newName: "ux_quiz_sessions_join_code");

            migrationBuilder.RenameIndex(
                name: "IX_QuizSessionParticipants_ConnectionId",
                table: "QuizSessionParticipants",
                newName: "ux_quiz_session_participants_connection_id");

            migrationBuilder.CreateIndex(
                name: "ux_quizzes_slug",
                table: "Quizzes",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "QuizSessionParticipants",
                columns: new[] { "QuizSessionId", "UserId" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessionAnswers_QuizSessions_QuizSessionId",
                table: "QuizSessionAnswers",
                column: "QuizSessionId",
                principalTable: "QuizSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_QuizSessionAnswers_QuizSessions_QuizSessionId",
                table: "QuizSessionAnswers");

            migrationBuilder.DropIndex(
                name: "ux_quizzes_slug",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "QuizSessionParticipants");

            migrationBuilder.RenameIndex(
                name: "ux_quiz_sessions_join_code",
                table: "QuizSessions",
                newName: "IX_QuizSessions_JoinCode");

            migrationBuilder.RenameIndex(
                name: "ux_quiz_session_participants_connection_id",
                table: "QuizSessionParticipants",
                newName: "IX_QuizSessionParticipants_ConnectionId");

            migrationBuilder.CreateIndex(
                name: "IX_QuizSessionParticipants_QuizSessionId",
                table: "QuizSessionParticipants",
                column: "QuizSessionId");
        }
    }
}
