using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class TrackSessionAnalytics : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "analytics_processed",
                table: "quiz_session",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            // Historical sessions lack a receipt. Do not replay their answers into existing totals.
            migrationBuilder.Sql("""UPDATE quiz_session SET analytics_processed = true WHERE "Status" = 'Completed'""");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "analytics_processed", table: "quiz_session");
        }
    }
}
