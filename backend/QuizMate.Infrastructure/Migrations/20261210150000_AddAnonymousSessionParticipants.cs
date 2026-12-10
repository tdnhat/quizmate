using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAnonymousSessionParticipants : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "QuizSessionParticipants");

            migrationBuilder.AlterColumn<int>(
                name: "UserId",
                table: "QuizSessionParticipants",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<Guid>(
                name: "GuestId",
                table: "QuizSessionParticipants",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "GuestName",
                table: "QuizSessionParticipants",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_quiz_session_id_guest_id",
                table: "QuizSessionParticipants",
                columns: new[] { "QuizSessionId", "GuestId" },
                unique: true,
                filter: "\"GuestId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "QuizSessionParticipants",
                columns: new[] { "QuizSessionId", "UserId" },
                unique: true,
                filter: "\"UserId\" IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_session_participants_identity",
                table: "QuizSessionParticipants",
                sql: "(\"UserId\" IS NOT NULL AND \"GuestId\" IS NULL) OR (\"UserId\" IS NULL AND \"GuestId\" IS NOT NULL AND \"GuestName\" IS NOT NULL AND length(btrim(\"GuestName\")) > 0)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_quiz_session_participants_identity",
                table: "QuizSessionParticipants");

            migrationBuilder.DropIndex(
                name: "ux_quiz_session_participants_quiz_session_id_guest_id",
                table: "QuizSessionParticipants");

            migrationBuilder.DropIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "QuizSessionParticipants");

            migrationBuilder.Sql("DELETE FROM \"QuizSessionParticipants\" WHERE \"UserId\" IS NULL;");

            migrationBuilder.DropColumn(
                name: "GuestId",
                table: "QuizSessionParticipants");

            migrationBuilder.DropColumn(
                name: "GuestName",
                table: "QuizSessionParticipants");

            migrationBuilder.AlterColumn<int>(
                name: "UserId",
                table: "QuizSessionParticipants",
                type: "integer",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "QuizSessionParticipants",
                columns: new[] { "QuizSessionId", "UserId" },
                unique: true);
        }
    }
}
