using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class EnforceUniqueSavedQuizzesAndCategorySlugs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Before the unique indexes: a repeated save of the same quiz carries no information, so keep the
            // oldest. Categories sharing a slug keep it on the oldest; later ones get their id appended.
            migrationBuilder.Sql(
                """
                DELETE FROM "SavedQuizzes" AS later
                USING "SavedQuizzes" AS earlier
                WHERE later."AppUserId" = earlier."AppUserId"
                  AND later."QuizId" = earlier."QuizId"
                  AND later."Id" > earlier."Id";
                """);
            migrationBuilder.Sql(
                """
                UPDATE "Categories" AS later
                SET "Slug" = later."Slug" || '-' || later."Id"
                WHERE EXISTS (
                    SELECT 1 FROM "Categories" AS earlier
                    WHERE earlier."Slug" = later."Slug" AND earlier."Id" < later."Id");
                """);

            migrationBuilder.DropIndex(
                name: "IX_SavedQuizzes_AppUserId",
                table: "SavedQuizzes");

            migrationBuilder.CreateIndex(
                name: "ux_saved_quizzes_app_user_id_quiz_id",
                table: "SavedQuizzes",
                columns: new[] { "AppUserId", "QuizId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_categories_slug",
                table: "Categories",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ux_saved_quizzes_app_user_id_quiz_id",
                table: "SavedQuizzes");

            migrationBuilder.DropIndex(
                name: "ux_categories_slug",
                table: "Categories");

            migrationBuilder.CreateIndex(
                name: "IX_SavedQuizzes_AppUserId",
                table: "SavedQuizzes",
                column: "AppUserId");
        }
    }
}
