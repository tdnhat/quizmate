using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class SeparateQuizDraftFromPublishedContent : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "DraftCategoryId",
                table: "Quizzes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string[]>(
                name: "DraftImageUrls",
                table: "Quizzes",
                type: "text[]",
                nullable: false,
                defaultValue: System.Array.Empty<string>());

            migrationBuilder.AddColumn<string>(
                name: "PendingDraft",
                table: "Quizzes",
                type: "jsonb",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_draft_category_id",
                table: "Quizzes",
                column: "DraftCategoryId");

            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_categories_draft_category_id",
                table: "Quizzes",
                column: "DraftCategoryId",
                principalTable: "Categories",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_quizzes_categories_draft_category_id",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "ix_quizzes_draft_category_id",
                table: "Quizzes");

            migrationBuilder.DropColumn(name: "DraftCategoryId", table: "Quizzes");
            migrationBuilder.DropColumn(name: "DraftImageUrls", table: "Quizzes");
            migrationBuilder.DropColumn(name: "PendingDraft", table: "Quizzes");
        }
    }
}
