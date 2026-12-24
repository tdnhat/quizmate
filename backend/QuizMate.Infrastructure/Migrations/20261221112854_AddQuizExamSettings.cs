using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddQuizExamSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "exam_settings",
                table: "quiz",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "exam_settings",
                table: "quiz");
        }
    }
}
