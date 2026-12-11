using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class RemoveQuizSlug : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ux_quizzes_slug",
                table: "quiz");

            migrationBuilder.DropColumn(
                name: "Slug",
                table: "quiz");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Slug",
                table: "quiz",
                type: "text",
                nullable: true);

            // The original slugs were dropped. Rebuild unique values from the quiz IDs.
            migrationBuilder.Sql("""
                UPDATE quiz
                SET "Slug" = 'quiz-' || COALESCE(original_quiz_id, "Id")::text
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Slug",
                table: "quiz",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "ux_quizzes_slug",
                table: "quiz",
                column: "Slug",
                unique: true,
                filter: "\"Status\" <> 'PublishedCopy'");
        }
    }
}
