using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddResultAttemptedAtIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_result_UserId",
                table: "result");

            migrationBuilder.CreateIndex(
                name: "ix_results_attempted_at",
                table: "result",
                column: "AttemptedAt");

            migrationBuilder.CreateIndex(
                name: "ix_results_user_id_attempted_at",
                table: "result",
                columns: new[] { "UserId", "AttemptedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_results_attempted_at",
                table: "result");

            migrationBuilder.DropIndex(
                name: "ix_results_user_id_attempted_at",
                table: "result");

            migrationBuilder.CreateIndex(
                name: "IX_result_UserId",
                table: "result",
                column: "UserId");
        }
    }
}
