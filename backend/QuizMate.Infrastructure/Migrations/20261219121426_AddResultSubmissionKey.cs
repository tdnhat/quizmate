using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddResultSubmissionKey : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "result_submission_key",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    client_submission_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    submission_fingerprint = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    result_id = table.Column<int>(type: "integer", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_result_submission_key", x => x.id);
                    table.CheckConstraint("ck_result_submission_key_committed", "(status = 'Committed' AND submission_fingerprint IS NOT NULL) OR (status = 'Aborted' AND result_id IS NULL)");
                    table.CheckConstraint("ck_result_submission_key_status", "\"status\" IN ('Committed', 'Aborted')");
                    table.ForeignKey(
                        name: "fk_result_submission_key_result_id",
                        column: x => x.result_id,
                        principalTable: "result",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_result_submission_key_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_result_submission_key_result_id",
                table: "result_submission_key",
                column: "result_id");

            migrationBuilder.CreateIndex(
                name: "ux_result_submission_key_user_client",
                table: "result_submission_key",
                columns: new[] { "user_id", "client_submission_id" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "result_submission_key");
        }
    }
}
