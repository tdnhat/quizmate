using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class AddResultRetry : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "retry_of_result_id",
                table: "result",
                type: "integer",
                nullable: true);

            migrationBuilder.DropCheckConstraint(name: "ck_results_source", table: "result");
            migrationBuilder.AddCheckConstraint(
                name: "ck_results_source",
                table: "result",
                sql: "source IN ('Solo', 'Assignment', 'SmartPractice', 'Retry')");
            migrationBuilder.AddCheckConstraint(
                name: "ck_result_retry",
                table: "result",
                sql: "(source = 'Retry') = (retry_of_result_id IS NOT NULL) AND (retry_of_result_id IS NULL OR assignment_id IS NULL)");

            migrationBuilder.CreateIndex(
                name: "ix_result_retry_of_result_id_published_id",
                table: "result",
                columns: new[] { "retry_of_result_id", "PublishedId" });
            migrationBuilder.AddForeignKey(
                name: "fk_result_result_retry_of_result_id",
                table: "result",
                columns: new[] { "retry_of_result_id", "PublishedId" },
                principalTable: "result",
                principalColumns: new[] { "Id", "PublishedId" },
                onDelete: ReferentialAction.NoAction);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Refuse to discard the provenance of saved retries on rollback.
            migrationBuilder.DropCheckConstraint(name: "ck_results_source", table: "result");
            migrationBuilder.AddCheckConstraint(
                name: "ck_results_source",
                table: "result",
                sql: "source IN ('Solo', 'Assignment', 'SmartPractice')");
            migrationBuilder.DropForeignKey(name: "fk_result_result_retry_of_result_id", table: "result");
            migrationBuilder.DropIndex(name: "ix_result_retry_of_result_id_published_id", table: "result");
            migrationBuilder.DropCheckConstraint(name: "ck_result_retry", table: "result");
            migrationBuilder.DropColumn(name: "retry_of_result_id", table: "result");
        }
    }
}
