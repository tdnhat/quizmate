using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <summary>
    /// Names user foreign keys by role: a quiz's owner (<c>OwnerId</c>), and the user of a result or saved quiz
    /// (<c>UserId</c>). Renames only, so no data moves; constraints and indexes keep their definitions.
    /// </summary>
    public partial class RenameUserForeignKeysByRole : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "AppUserId",
                table: "Quizzes",
                newName: "OwnerId");

            migrationBuilder.RenameIndex(
                name: "IX_Quizzes_AppUserId",
                table: "Quizzes",
                newName: "IX_Quizzes_OwnerId");

            migrationBuilder.RenameColumn(
                name: "AppUserId",
                table: "Results",
                newName: "UserId");

            migrationBuilder.RenameIndex(
                name: "IX_Results_AppUserId",
                table: "Results",
                newName: "IX_Results_UserId");

            migrationBuilder.RenameIndex(
                name: "ix_results_quiz_id_app_user_id",
                table: "Results",
                newName: "ix_results_quiz_id_user_id");

            migrationBuilder.RenameColumn(
                name: "AppUserId",
                table: "SavedQuizzes",
                newName: "UserId");

            migrationBuilder.RenameIndex(
                name: "ux_saved_quizzes_app_user_id_quiz_id",
                table: "SavedQuizzes",
                newName: "ux_saved_quizzes_user_id_quiz_id");

            // EF Core has no rename operation for foreign keys; keep their names in step with the convention.
            migrationBuilder.Sql("""
                ALTER TABLE "Quizzes" RENAME CONSTRAINT "FK_Quizzes_AspNetUsers_AppUserId" TO "FK_Quizzes_AspNetUsers_OwnerId";
                ALTER TABLE "Results" RENAME CONSTRAINT "FK_Results_AspNetUsers_AppUserId" TO "FK_Results_AspNetUsers_UserId";
                ALTER TABLE "SavedQuizzes" RENAME CONSTRAINT "FK_SavedQuizzes_AspNetUsers_AppUserId" TO "FK_SavedQuizzes_AspNetUsers_UserId";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                ALTER TABLE "Quizzes" RENAME CONSTRAINT "FK_Quizzes_AspNetUsers_OwnerId" TO "FK_Quizzes_AspNetUsers_AppUserId";
                ALTER TABLE "Results" RENAME CONSTRAINT "FK_Results_AspNetUsers_UserId" TO "FK_Results_AspNetUsers_AppUserId";
                ALTER TABLE "SavedQuizzes" RENAME CONSTRAINT "FK_SavedQuizzes_AspNetUsers_UserId" TO "FK_SavedQuizzes_AspNetUsers_AppUserId";
                """);

            migrationBuilder.RenameIndex(
                name: "ux_saved_quizzes_user_id_quiz_id",
                table: "SavedQuizzes",
                newName: "ux_saved_quizzes_app_user_id_quiz_id");

            migrationBuilder.RenameColumn(
                name: "UserId",
                table: "SavedQuizzes",
                newName: "AppUserId");

            migrationBuilder.RenameIndex(
                name: "ix_results_quiz_id_user_id",
                table: "Results",
                newName: "ix_results_quiz_id_app_user_id");

            migrationBuilder.RenameIndex(
                name: "IX_Results_UserId",
                table: "Results",
                newName: "IX_Results_AppUserId");

            migrationBuilder.RenameColumn(
                name: "UserId",
                table: "Results",
                newName: "AppUserId");

            migrationBuilder.RenameIndex(
                name: "IX_Quizzes_OwnerId",
                table: "Quizzes",
                newName: "IX_Quizzes_AppUserId");

            migrationBuilder.RenameColumn(
                name: "OwnerId",
                table: "Quizzes",
                newName: "AppUserId");
        }
    }
}
