using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class AddLearningPreferences : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int[]>(
                name: "favorite_subject_ids",
                table: "student_profile",
                type: "integer[]",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "onboarding_dismissed",
                table: "student_profile",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "favorite_subject_ids", table: "student_profile");
            migrationBuilder.DropColumn(name: "onboarding_dismissed", table: "student_profile");
        }
    }
}
