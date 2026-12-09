using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class OrderQuestionsAndEnforceAnswerOwnership : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Index",
                table: "Questions",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "Index",
                table: "Answers",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "QuizId",
                table: "ResultAnswers",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "QuizId",
                table: "QuizSessionAnswers",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Keep the order existing rows were most likely shown in (insertion order),
            // and copy each graded answer's quiz from its result or session.
            migrationBuilder.Sql(
                """
                UPDATE "Questions" AS q
                SET "Index" = ordered.ordinal
                FROM (
                    SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "QuizId" ORDER BY "Id") - 1 AS ordinal
                    FROM "Questions"
                ) AS ordered
                WHERE q."Id" = ordered."Id";

                UPDATE "Answers" AS a
                SET "Index" = ordered.ordinal
                FROM (
                    SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "QuestionId" ORDER BY "Id") - 1 AS ordinal
                    FROM "Answers"
                ) AS ordered
                WHERE a."Id" = ordered."Id";

                UPDATE "ResultAnswers" AS ra
                SET "QuizId" = r."QuizId"
                FROM "Results" AS r
                WHERE ra."ResultId" = r."Id";

                UPDATE "QuizSessionAnswers" AS sa
                SET "QuizId" = s."QuizId"
                FROM "QuizSessions" AS s
                WHERE sa."QuizSessionId" = s."Id";
                """);

            migrationBuilder.DropForeignKey(name: "FK_ResultAnswers_Results_ResultId", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "FK_ResultAnswers_Questions_QuestionId", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "FK_ResultAnswers_Answers_AnswerId", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(
                name: "FK_QuizSessionAnswers_QuizSessions_QuizSessionId",
                table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(
                name: "FK_QuizSessionAnswers_Questions_QuestionId",
                table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(name: "FK_QuizSessionAnswers_Answers_AnswerId", table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(
                name: "FK_QuizSessionAnswers_QuizSessionParticipants_ParticipantId",
                table: "QuizSessionAnswers");

            migrationBuilder.DropIndex(name: "IX_Questions_QuizId", table: "Questions");
            migrationBuilder.DropIndex(name: "IX_Answers_QuestionId", table: "Answers");
            migrationBuilder.DropIndex(name: "IX_ResultAnswers_AnswerId", table: "ResultAnswers");
            migrationBuilder.DropIndex(name: "IX_ResultAnswers_QuestionId", table: "ResultAnswers");
            migrationBuilder.DropIndex(name: "IX_QuizSessionAnswers_AnswerId", table: "QuizSessionAnswers");
            migrationBuilder.DropIndex(name: "IX_QuizSessionAnswers_ParticipantId", table: "QuizSessionAnswers");
            migrationBuilder.DropIndex(name: "IX_QuizSessionAnswers_QuestionId", table: "QuizSessionAnswers");

            migrationBuilder.AddUniqueConstraint(
                name: "ak_questions_id_quiz_id",
                table: "Questions",
                columns: new[] { "Id", "QuizId" });

            migrationBuilder.AddUniqueConstraint(
                name: "ak_answers_id_question_id",
                table: "Answers",
                columns: new[] { "Id", "QuestionId" });

            migrationBuilder.AddUniqueConstraint(
                name: "ak_results_id_quiz_id",
                table: "Results",
                columns: new[] { "Id", "QuizId" });

            migrationBuilder.AddUniqueConstraint(
                name: "ak_quiz_sessions_id_quiz_id",
                table: "QuizSessions",
                columns: new[] { "Id", "QuizId" });

            migrationBuilder.AddUniqueConstraint(
                name: "ak_quiz_session_participants_id_quiz_session_id",
                table: "QuizSessionParticipants",
                columns: new[] { "Id", "QuizSessionId" });

            migrationBuilder.CreateIndex(
                name: "ix_questions_quiz_id_index",
                table: "Questions",
                columns: new[] { "QuizId", "Index" });

            migrationBuilder.CreateIndex(
                name: "ix_answers_question_id_index",
                table: "Answers",
                columns: new[] { "QuestionId", "Index" });

            migrationBuilder.CreateIndex(
                name: "ix_result_answers_result_id_quiz_id",
                table: "ResultAnswers",
                columns: new[] { "ResultId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ix_result_answers_question_id_quiz_id",
                table: "ResultAnswers",
                columns: new[] { "QuestionId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ix_result_answers_answer_id_question_id",
                table: "ResultAnswers",
                columns: new[] { "AnswerId", "QuestionId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_quiz_session_id_quiz_id",
                table: "QuizSessionAnswers",
                columns: new[] { "QuizSessionId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_question_id_quiz_id",
                table: "QuizSessionAnswers",
                columns: new[] { "QuestionId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_answer_id_question_id",
                table: "QuizSessionAnswers",
                columns: new[] { "AnswerId", "QuestionId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_participant_id_quiz_session_id",
                table: "QuizSessionAnswers",
                columns: new[] { "ParticipantId", "QuizSessionId" });

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_index",
                table: "Questions",
                sql: "\"Index\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "ck_answers_index",
                table: "Answers",
                sql: "\"Index\" >= 0");

            // These fail if an existing row already points across quizzes, questions or sessions.
            // Such rows must be corrected or removed before this migration runs.
            migrationBuilder.AddForeignKey(
                name: "fk_result_answers_results_result_id_quiz_id",
                table: "ResultAnswers",
                columns: new[] { "ResultId", "QuizId" },
                principalTable: "Results",
                principalColumns: new[] { "Id", "QuizId" },
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_result_answers_questions_question_id_quiz_id",
                table: "ResultAnswers",
                columns: new[] { "QuestionId", "QuizId" },
                principalTable: "Questions",
                principalColumns: new[] { "Id", "QuizId" });

            migrationBuilder.AddForeignKey(
                name: "fk_result_answers_answers_answer_id_question_id",
                table: "ResultAnswers",
                columns: new[] { "AnswerId", "QuestionId" },
                principalTable: "Answers",
                principalColumns: new[] { "Id", "QuestionId" });

            migrationBuilder.AddForeignKey(
                name: "fk_quiz_session_answers_quiz_sessions_quiz_session_id_quiz_id",
                table: "QuizSessionAnswers",
                columns: new[] { "QuizSessionId", "QuizId" },
                principalTable: "QuizSessions",
                principalColumns: new[] { "Id", "QuizId" },
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_quiz_session_answers_questions_question_id_quiz_id",
                table: "QuizSessionAnswers",
                columns: new[] { "QuestionId", "QuizId" },
                principalTable: "Questions",
                principalColumns: new[] { "Id", "QuizId" });

            migrationBuilder.AddForeignKey(
                name: "fk_quiz_session_answers_answers_answer_id_question_id",
                table: "QuizSessionAnswers",
                columns: new[] { "AnswerId", "QuestionId" },
                principalTable: "Answers",
                principalColumns: new[] { "Id", "QuestionId" });

            migrationBuilder.AddForeignKey(
                name: "fk_quiz_session_answers_participants_participant_id_quiz_session_id",
                table: "QuizSessionAnswers",
                columns: new[] { "ParticipantId", "QuizSessionId" },
                principalTable: "QuizSessionParticipants",
                principalColumns: new[] { "Id", "QuizSessionId" },
                onDelete: ReferentialAction.Cascade);

            // Like the keys they replace (DeferGradedAnswerForeignKeys), check at commit so a quiz delete can
            // cascade to questions and to graded answers along separate paths.
            migrationBuilder.Sql(
                """
                ALTER TABLE "ResultAnswers"
                    ALTER CONSTRAINT "fk_result_answers_questions_question_id_quiz_id" DEFERRABLE INITIALLY DEFERRED,
                    ALTER CONSTRAINT "fk_result_answers_answers_answer_id_question_id" DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE "QuizSessionAnswers"
                    ALTER CONSTRAINT "fk_quiz_session_answers_questions_question_id_quiz_id" DEFERRABLE INITIALLY DEFERRED,
                    ALTER CONSTRAINT "fk_quiz_session_answers_answers_answer_id_question_id" DEFERRABLE INITIALLY DEFERRED;
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(name: "fk_result_answers_results_result_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "fk_result_answers_questions_question_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "fk_result_answers_answers_answer_id_question_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(
                name: "fk_quiz_session_answers_quiz_sessions_quiz_session_id_quiz_id",
                table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(
                name: "fk_quiz_session_answers_questions_question_id_quiz_id",
                table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(
                name: "fk_quiz_session_answers_answers_answer_id_question_id",
                table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(
                name: "fk_quiz_session_answers_participants_participant_id_quiz_session_id",
                table: "QuizSessionAnswers");

            migrationBuilder.DropCheckConstraint(name: "ck_questions_index", table: "Questions");
            migrationBuilder.DropCheckConstraint(name: "ck_answers_index", table: "Answers");

            migrationBuilder.DropIndex(name: "ix_questions_quiz_id_index", table: "Questions");
            migrationBuilder.DropIndex(name: "ix_answers_question_id_index", table: "Answers");
            migrationBuilder.DropIndex(name: "ix_result_answers_result_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropIndex(name: "ix_result_answers_question_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropIndex(name: "ix_result_answers_answer_id_question_id", table: "ResultAnswers");
            migrationBuilder.DropIndex(name: "ix_quiz_session_answers_quiz_session_id_quiz_id", table: "QuizSessionAnswers");
            migrationBuilder.DropIndex(name: "ix_quiz_session_answers_question_id_quiz_id", table: "QuizSessionAnswers");
            migrationBuilder.DropIndex(name: "ix_quiz_session_answers_answer_id_question_id", table: "QuizSessionAnswers");
            migrationBuilder.DropIndex(
                name: "ix_quiz_session_answers_participant_id_quiz_session_id",
                table: "QuizSessionAnswers");

            migrationBuilder.DropUniqueConstraint(name: "ak_questions_id_quiz_id", table: "Questions");
            migrationBuilder.DropUniqueConstraint(name: "ak_answers_id_question_id", table: "Answers");
            migrationBuilder.DropUniqueConstraint(name: "ak_results_id_quiz_id", table: "Results");
            migrationBuilder.DropUniqueConstraint(name: "ak_quiz_sessions_id_quiz_id", table: "QuizSessions");
            migrationBuilder.DropUniqueConstraint(
                name: "ak_quiz_session_participants_id_quiz_session_id",
                table: "QuizSessionParticipants");

            migrationBuilder.DropColumn(name: "Index", table: "Questions");
            migrationBuilder.DropColumn(name: "Index", table: "Answers");
            migrationBuilder.DropColumn(name: "QuizId", table: "ResultAnswers");
            migrationBuilder.DropColumn(name: "QuizId", table: "QuizSessionAnswers");

            migrationBuilder.CreateIndex(name: "IX_Questions_QuizId", table: "Questions", column: "QuizId");
            migrationBuilder.CreateIndex(name: "IX_Answers_QuestionId", table: "Answers", column: "QuestionId");
            migrationBuilder.CreateIndex(name: "IX_ResultAnswers_AnswerId", table: "ResultAnswers", column: "AnswerId");
            migrationBuilder.CreateIndex(name: "IX_ResultAnswers_QuestionId", table: "ResultAnswers", column: "QuestionId");
            migrationBuilder.CreateIndex(name: "IX_QuizSessionAnswers_AnswerId", table: "QuizSessionAnswers", column: "AnswerId");
            migrationBuilder.CreateIndex(
                name: "IX_QuizSessionAnswers_ParticipantId",
                table: "QuizSessionAnswers",
                column: "ParticipantId");
            migrationBuilder.CreateIndex(
                name: "IX_QuizSessionAnswers_QuestionId",
                table: "QuizSessionAnswers",
                column: "QuestionId");

            migrationBuilder.AddForeignKey(
                name: "FK_ResultAnswers_Results_ResultId",
                table: "ResultAnswers",
                column: "ResultId",
                principalTable: "Results",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ResultAnswers_Questions_QuestionId",
                table: "ResultAnswers",
                column: "QuestionId",
                principalTable: "Questions",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ResultAnswers_Answers_AnswerId",
                table: "ResultAnswers",
                column: "AnswerId",
                principalTable: "Answers",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessionAnswers_QuizSessions_QuizSessionId",
                table: "QuizSessionAnswers",
                column: "QuizSessionId",
                principalTable: "QuizSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessionAnswers_Questions_QuestionId",
                table: "QuizSessionAnswers",
                column: "QuestionId",
                principalTable: "Questions",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessionAnswers_Answers_AnswerId",
                table: "QuizSessionAnswers",
                column: "AnswerId",
                principalTable: "Answers",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizSessionAnswers_QuizSessionParticipants_ParticipantId",
                table: "QuizSessionAnswers",
                column: "ParticipantId",
                principalTable: "QuizSessionParticipants",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.Sql(
                """
                ALTER TABLE "ResultAnswers"
                    ALTER CONSTRAINT "FK_ResultAnswers_Questions_QuestionId" DEFERRABLE INITIALLY DEFERRED,
                    ALTER CONSTRAINT "FK_ResultAnswers_Answers_AnswerId" DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE "QuizSessionAnswers"
                    ALTER CONSTRAINT "FK_QuizSessionAnswers_Questions_QuestionId" DEFERRABLE INITIALLY DEFERRED,
                    ALTER CONSTRAINT "FK_QuizSessionAnswers_Answers_AnswerId" DEFERRABLE INITIALLY DEFERRED;
                """);
        }
    }
}
