using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class TrackResultAnalytics : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Treat historical results as processed. Older application instances may still insert during rollout.
            migrationBuilder.AddColumn<bool>(
                name: "analytics_processed",
                table: "result",
                type: "boolean",
                nullable: false,
                defaultValue: true);
            migrationBuilder.Sql("ALTER TABLE result ALTER COLUMN analytics_processed SET DEFAULT false");
            migrationBuilder.CreateIndex(
                name: "ix_result_pending_analytics",
                table: "result",
                columns: new[] { "UserId", "Id" },
                filter: "NOT analytics_processed");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "ix_result_pending_analytics", table: "result");
            migrationBuilder.DropColumn(name: "analytics_processed", table: "result");
        }
    }
}
