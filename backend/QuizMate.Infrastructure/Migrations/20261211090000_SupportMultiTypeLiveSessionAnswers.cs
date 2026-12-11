using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class SupportMultiTypeLiveSessionAnswers : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_quiz_session_answers_points_earned",
                table: "quiz_session_answer");

            migrationBuilder.RenameColumn(
                name: "PointsEarned",
                table: "quiz_session_answer",
                newName: "EarnedPoints");

            migrationBuilder.AlterColumn<decimal>(
                name: "EarnedPoints",
                table: "quiz_session_answer",
                type: "numeric(8,2)",
                precision: 8,
                scale: 2,
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<int>(
                name: "AnswerId",
                table: "quiz_session_answer",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<string>(
                name: "submitted_payload",
                table: "quiz_session_answer",
                type: "jsonb",
                nullable: true);

            // Every existing row is a single-choice answer: record it in the single-choice grader's shape.
            migrationBuilder.Sql("""
                UPDATE quiz_session_answer
                SET submitted_payload = jsonb_build_object('selectedAnswerId', "AnswerId")
                """);

            migrationBuilder.AlterColumn<string>(
                name: "submitted_payload",
                table: "quiz_session_answer",
                type: "jsonb",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "jsonb",
                oldNullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_session_answers_earned_points",
                table: "quiz_session_answer",
                sql: "\"EarnedPoints\" >= 0");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The old schema can hold only single-choice answers: answers to other question types are dropped,
            // and partial-credit points are rounded to whole points.
            migrationBuilder.Sql("""
                DELETE FROM quiz_session_answer
                WHERE "AnswerId" IS NULL
                """);

            migrationBuilder.DropCheckConstraint(
                name: "ck_quiz_session_answers_earned_points",
                table: "quiz_session_answer");

            migrationBuilder.DropColumn(
                name: "submitted_payload",
                table: "quiz_session_answer");

            migrationBuilder.AlterColumn<int>(
                name: "AnswerId",
                table: "quiz_session_answer",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "EarnedPoints",
                table: "quiz_session_answer",
                type: "integer",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(8,2)",
                oldPrecision: 8,
                oldScale: 2);

            migrationBuilder.RenameColumn(
                name: "EarnedPoints",
                table: "quiz_session_answer",
                newName: "PointsEarned");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quiz_session_answers_points_earned",
                table: "quiz_session_answer",
                sql: "\"PointsEarned\" >= 0");
        }
    }
}
