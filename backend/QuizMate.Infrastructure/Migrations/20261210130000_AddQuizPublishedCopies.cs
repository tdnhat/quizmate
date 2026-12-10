using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <summary>
    /// Replaces the JSONB pending draft with a draft that always lives on the quiz row, and freezes published
    /// content into PublishedCopy rows that results and live sessions pin.
    /// </summary>
    public partial class AddQuizPublishedCopies : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Keys that tie graded answers to a quiz move from the quiz to its published copy.
            migrationBuilder.DropForeignKey(name: "fk_result_answers_results_result_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "fk_result_answers_questions_question_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "fk_quiz_session_answers_quiz_sessions_quiz_session_id_quiz_id", table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(name: "fk_quiz_session_answers_questions_question_id_quiz_id", table: "QuizSessionAnswers");
            migrationBuilder.DropUniqueConstraint(name: "ak_results_id_quiz_id", table: "Results");
            migrationBuilder.DropUniqueConstraint(name: "ak_quiz_sessions_id_quiz_id", table: "QuizSessions");

            migrationBuilder.DropForeignKey(name: "fk_quizzes_categories_draft_category_id", table: "Quizzes");
            migrationBuilder.DropIndex(name: "ix_quizzes_draft_category_id", table: "Quizzes");
            migrationBuilder.DropIndex(name: "ux_quizzes_slug", table: "Quizzes");
            migrationBuilder.DropCheckConstraint(name: "ck_quizzes_status", table: "Quizzes");

            migrationBuilder.RenameColumn(name: "PublishedAt", table: "Quizzes", newName: "published_on");
            migrationBuilder.AddColumn<int>(name: "published_id", table: "Quizzes", type: "integer", nullable: true);
            migrationBuilder.AddColumn<int>(name: "original_quiz_id", table: "Quizzes", type: "integer", nullable: true);
            migrationBuilder.AddColumn<bool>(name: "has_unpublished_changes", table: "Quizzes", type: "boolean", nullable: false, defaultValue: false);
            migrationBuilder.AddColumn<int>(name: "PublishedId", table: "Results", type: "integer", nullable: true);
            migrationBuilder.AddColumn<int>(name: "PublishedId", table: "QuizSessions", type: "integer", nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_status",
                table: "Quizzes",
                sql: "\"Status\" IN ('Draft', 'Published', 'Archived', 'PublishedCopy')");

            // Until now the quiz row held the live content and PendingDraft held later edits. Freeze the live content
            // into a copy that keeps the existing question and answer IDs, so graded answers stay valid, then rebuild
            // the draft on the quiz row from PendingDraft or from the copy.
            migrationBuilder.Sql("""
                INSERT INTO "Quizzes" (
                    "AppUserId", "Title", "Slug", "Description", "CategoryId", "Thumbnail", "TimeMinutes", "Difficulty",
                    "PassingScore", "IsPublic", "Status", "Tags", "CreatedAt", published_on, original_quiz_id,
                    has_unpublished_changes, "DraftImageUrls"
                )
                SELECT q."AppUserId", q."Title", q."Slug", q."Description", q."CategoryId", q."Thumbnail", q."TimeMinutes",
                       q."Difficulty", q."PassingScore", q."IsPublic", 'PublishedCopy', q."Tags",
                       COALESCE(q.published_on, q."CreatedAt"), COALESCE(q.published_on, q."CreatedAt"), q."Id",
                       FALSE, ARRAY[]::text[]
                FROM "Quizzes" q
                WHERE q."Status" IN ('Published', 'Archived')
                   OR q.published_on IS NOT NULL
                   OR EXISTS (SELECT 1 FROM "Results" r WHERE r."QuizId" = q."Id")
                   OR EXISTS (SELECT 1 FROM "QuizSessions" s WHERE s."QuizId" = q."Id");

                UPDATE "Quizzes" root
                SET published_id = copy."Id", published_on = copy.published_on
                FROM "Quizzes" copy
                WHERE copy.original_quiz_id = root."Id";

                UPDATE "Questions" question
                SET "QuizId" = root.published_id
                FROM "Quizzes" root
                WHERE root."Id" = question."QuizId" AND root.published_id IS NOT NULL;

                UPDATE "ResultAnswers" answer
                SET "QuizId" = root.published_id
                FROM "Quizzes" root
                WHERE root."Id" = answer."QuizId" AND root.published_id IS NOT NULL;

                UPDATE "QuizSessionAnswers" answer
                SET "QuizId" = root.published_id
                FROM "Quizzes" root
                WHERE root."Id" = answer."QuizId" AND root.published_id IS NOT NULL;

                UPDATE "Results" result
                SET "PublishedId" = root.published_id
                FROM "Quizzes" root
                WHERE root."Id" = result."QuizId";

                UPDATE "QuizSessions" session
                SET "PublishedId" = root.published_id
                FROM "Quizzes" root
                WHERE root."Id" = session."QuizId";

                -- Quizzes with pending edits take their draft details from PendingDraft.
                UPDATE "Quizzes" q
                SET "Title" = q."PendingDraft"->>'Title',
                    "Description" = q."PendingDraft"->>'Description',
                    "Thumbnail" = q."PendingDraft"->>'Thumbnail',
                    "TimeMinutes" = (q."PendingDraft"->>'TimeMinutes')::integer,
                    "Difficulty" = q."PendingDraft"->>'Difficulty',
                    "PassingScore" = (q."PendingDraft"->>'PassingScore')::integer,
                    "Tags" = ARRAY(SELECT jsonb_array_elements_text(COALESCE(q."PendingDraft"->'Tags', '[]'::jsonb))),
                    "CategoryId" = q."DraftCategoryId",
                    has_unpublished_changes = TRUE
                WHERE q."PendingDraft" IS NOT NULL AND q."DraftCategoryId" IS NOT NULL;

                INSERT INTO "Questions" ("QuizId", "Text", "QuestionType", "Points", "ImageUrl", "Explanation", "Index", "TimeLimitSeconds")
                SELECT q."Id",
                       COALESCE(item.value->>'Text', ''),
                       COALESCE(item.value->>'QuestionType', 'SingleChoice'),
                       GREATEST(COALESCE((item.value->>'Points')::integer, 1), 1),
                       item.value->>'ImageUrl',
                       item.value->>'Explanation',
                       (item.position - 1)::integer,
                       (item.value->>'TimeLimitSeconds')::integer
                FROM "Quizzes" q
                CROSS JOIN LATERAL jsonb_array_elements(q."PendingDraft"->'Questions') WITH ORDINALITY AS item(value, position)
                WHERE q."PendingDraft" IS NOT NULL AND q."DraftCategoryId" IS NOT NULL;

                INSERT INTO "Answers" ("QuestionId", "Text", "IsCorrect", "Explanation", "Index")
                SELECT draft."Id",
                       COALESCE(answer.value->>'Text', ''),
                       COALESCE((answer.value->>'IsCorrect')::boolean, FALSE),
                       answer.value->>'Explanation',
                       (answer.position - 1)::integer
                FROM "Quizzes" q
                CROSS JOIN LATERAL jsonb_array_elements(q."PendingDraft"->'Questions') WITH ORDINALITY AS item(value, position)
                JOIN "Questions" draft ON draft."QuizId" = q."Id" AND draft."Index" = item.position - 1
                CROSS JOIN LATERAL jsonb_array_elements(COALESCE(item.value->'Answers', '[]'::jsonb)) WITH ORDINALITY AS answer(value, position)
                WHERE q."PendingDraft" IS NOT NULL AND q."DraftCategoryId" IS NOT NULL;

                -- Every other published quiz starts its draft as a clone of its copy.
                INSERT INTO "Questions" ("QuizId", "Text", "QuestionType", "Points", "ImageUrl", "Explanation", "Index", "TimeLimitSeconds")
                SELECT root."Id", published."Text", published."QuestionType", published."Points", published."ImageUrl",
                       published."Explanation", published."Index", published."TimeLimitSeconds"
                FROM "Quizzes" root
                JOIN "Questions" published ON published."QuizId" = root.published_id
                WHERE root.published_id IS NOT NULL AND NOT (root."PendingDraft" IS NOT NULL AND root."DraftCategoryId" IS NOT NULL);

                INSERT INTO "Answers" ("QuestionId", "Text", "IsCorrect", "Explanation", "Index")
                SELECT draft."Id", answer."Text", answer."IsCorrect", answer."Explanation", answer."Index"
                FROM "Quizzes" root
                JOIN "Questions" published ON published."QuizId" = root.published_id
                JOIN "Questions" draft ON draft."QuizId" = root."Id" AND draft."Index" = published."Index"
                JOIN "Answers" answer ON answer."QuestionId" = published."Id"
                WHERE root.published_id IS NOT NULL AND NOT (root."PendingDraft" IS NOT NULL AND root."DraftCategoryId" IS NOT NULL);
                """);

            migrationBuilder.AlterColumn<int>(name: "PublishedId", table: "Results", type: "integer", nullable: false,
                oldClrType: typeof(int), oldType: "integer", oldNullable: true);
            migrationBuilder.AlterColumn<int>(name: "PublishedId", table: "QuizSessions", type: "integer", nullable: false,
                oldClrType: typeof(int), oldType: "integer", oldNullable: true);

            migrationBuilder.DropColumn(name: "PendingDraft", table: "Quizzes");
            migrationBuilder.DropColumn(name: "DraftCategoryId", table: "Quizzes");
            migrationBuilder.DropColumn(name: "DraftImageUrls", table: "Quizzes");

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_published_copy",
                table: "Quizzes",
                sql: "(\"Status\" = 'PublishedCopy') = (original_quiz_id IS NOT NULL) AND (\"Status\" <> 'PublishedCopy' OR (published_id IS NULL AND published_on IS NOT NULL))");

            migrationBuilder.CreateIndex(
                name: "ux_quizzes_slug",
                table: "Quizzes",
                column: "Slug",
                unique: true,
                filter: "\"Status\" <> 'PublishedCopy'");
            migrationBuilder.CreateIndex(name: "ix_quizzes_published_id", table: "Quizzes", column: "published_id");
            migrationBuilder.CreateIndex(name: "ix_quizzes_original_quiz_id", table: "Quizzes", column: "original_quiz_id");
            migrationBuilder.CreateIndex(name: "ix_results_published_id", table: "Results", column: "PublishedId");
            migrationBuilder.CreateIndex(name: "ix_quiz_sessions_published_id", table: "QuizSessions", column: "PublishedId");

            migrationBuilder.AddUniqueConstraint(name: "ak_results_id_published_id", table: "Results", columns: new[] { "Id", "PublishedId" });
            migrationBuilder.AddUniqueConstraint(name: "ak_quiz_sessions_id_published_id", table: "QuizSessions", columns: new[] { "Id", "PublishedId" });

            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_published_quiz",
                table: "Quizzes",
                column: "published_id",
                principalTable: "Quizzes",
                principalColumn: "Id");
            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_original_quiz",
                table: "Quizzes",
                column: "original_quiz_id",
                principalTable: "Quizzes",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
            migrationBuilder.AddForeignKey(
                name: "fk_results_published_quiz",
                table: "Results",
                column: "PublishedId",
                principalTable: "Quizzes",
                principalColumn: "Id");
            migrationBuilder.AddForeignKey(
                name: "fk_quiz_sessions_published_quiz",
                table: "QuizSessions",
                column: "PublishedId",
                principalTable: "Quizzes",
                principalColumn: "Id");
            migrationBuilder.AddForeignKey(
                name: "fk_result_answers_results_result_id_published_id",
                table: "ResultAnswers",
                columns: new[] { "ResultId", "QuizId" },
                principalTable: "Results",
                principalColumns: new[] { "Id", "PublishedId" },
                onDelete: ReferentialAction.Cascade);
            migrationBuilder.AddForeignKey(
                name: "fk_result_answers_questions_question_id_quiz_id",
                table: "ResultAnswers",
                columns: new[] { "QuestionId", "QuizId" },
                principalTable: "Questions",
                principalColumns: new[] { "Id", "QuizId" });
            migrationBuilder.AddForeignKey(
                name: "fk_quiz_session_answers_quiz_sessions_quiz_session_id_published_id",
                table: "QuizSessionAnswers",
                columns: new[] { "QuizSessionId", "QuizId" },
                principalTable: "QuizSessions",
                principalColumns: new[] { "Id", "PublishedId" },
                onDelete: ReferentialAction.Cascade);
            migrationBuilder.AddForeignKey(
                name: "fk_quiz_session_answers_questions_question_id_quiz_id",
                table: "QuizSessionAnswers",
                columns: new[] { "QuestionId", "QuizId" },
                principalTable: "Questions",
                principalColumns: new[] { "Id", "QuizId" });

            // As before, question references are checked at commit, after a quiz delete has cascaded.
            migrationBuilder.Sql("""
                ALTER TABLE "ResultAnswers"
                    ALTER CONSTRAINT "fk_result_answers_questions_question_id_quiz_id" DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE "QuizSessionAnswers"
                    ALTER CONSTRAINT "fk_quiz_session_answers_questions_question_id_quiz_id" DEFERRABLE INITIALLY DEFERRED;
                """);

            migrationBuilder.CreateTable(
                name: "quiz_publish_trackings",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    quiz_id = table.Column<int>(type: "integer", nullable: false),
                    requested_by_id = table.Column<int>(type: "integer", nullable: false),
                    expected_version = table.Column<long>(type: "bigint", nullable: false),
                    connection_id = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true),
                    job_id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    status = table.Column<string>(type: "text", nullable: false),
                    published_id = table.Column<int>(type: "integer", nullable: true),
                    error_message = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_quiz_publish_trackings", x => x.id);
                    table.CheckConstraint("ck_quiz_publish_trackings_outcome", "status <> 'Succeeded' OR published_id IS NOT NULL");
                    table.CheckConstraint("ck_quiz_publish_trackings_status", "\"status\" IN ('InProgress', 'Succeeded', 'Failed')");
                    table.ForeignKey(
                        name: "fk_quiz_publish_trackings_quizzes_published_id",
                        column: x => x.published_id,
                        principalTable: "Quizzes",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "fk_quiz_publish_trackings_quizzes_quiz_id",
                        column: x => x.quiz_id,
                        principalTable: "Quizzes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_quiz_publish_trackings_users_requested_by_id",
                        column: x => x.requested_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_publish_trackings_published_id",
                table: "quiz_publish_trackings",
                column: "published_id");
            migrationBuilder.CreateIndex(
                name: "ix_quiz_publish_trackings_quiz_id_created_at",
                table: "quiz_publish_trackings",
                columns: new[] { "quiz_id", "created_at" });
            migrationBuilder.CreateIndex(
                name: "ix_quiz_publish_trackings_requested_by_id",
                table: "quiz_publish_trackings",
                column: "requested_by_id");
            migrationBuilder.CreateIndex(
                name: "ux_quiz_publish_trackings_quiz_id_in_progress",
                table: "quiz_publish_trackings",
                column: "quiz_id",
                unique: true,
                filter: "status = 'InProgress'");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Copies would have to be folded back into PendingDraft and their question IDs reconciled, so the
            // downgrade is allowed only before anything has been published.
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM "Quizzes" WHERE "Status" = 'PublishedCopy') THEN
                        RAISE EXCEPTION 'Published quiz copies prevent downgrading below AddQuizPublishedCopies';
                    END IF;
                END $$;
                """);

            migrationBuilder.DropTable(name: "quiz_publish_trackings");

            migrationBuilder.DropForeignKey(name: "fk_quizzes_published_quiz", table: "Quizzes");
            migrationBuilder.DropForeignKey(name: "fk_quizzes_original_quiz", table: "Quizzes");
            migrationBuilder.DropForeignKey(name: "fk_results_published_quiz", table: "Results");
            migrationBuilder.DropForeignKey(name: "fk_quiz_sessions_published_quiz", table: "QuizSessions");
            migrationBuilder.DropForeignKey(name: "fk_result_answers_results_result_id_published_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "fk_result_answers_questions_question_id_quiz_id", table: "ResultAnswers");
            migrationBuilder.DropForeignKey(name: "fk_quiz_session_answers_quiz_sessions_quiz_session_id_published_id", table: "QuizSessionAnswers");
            migrationBuilder.DropForeignKey(name: "fk_quiz_session_answers_questions_question_id_quiz_id", table: "QuizSessionAnswers");
            migrationBuilder.DropUniqueConstraint(name: "ak_results_id_published_id", table: "Results");
            migrationBuilder.DropUniqueConstraint(name: "ak_quiz_sessions_id_published_id", table: "QuizSessions");

            migrationBuilder.DropIndex(name: "ux_quizzes_slug", table: "Quizzes");
            migrationBuilder.DropIndex(name: "ix_quizzes_published_id", table: "Quizzes");
            migrationBuilder.DropIndex(name: "ix_quizzes_original_quiz_id", table: "Quizzes");
            migrationBuilder.DropIndex(name: "ix_results_published_id", table: "Results");
            migrationBuilder.DropIndex(name: "ix_quiz_sessions_published_id", table: "QuizSessions");
            migrationBuilder.DropCheckConstraint(name: "ck_quizzes_published_copy", table: "Quizzes");
            migrationBuilder.DropCheckConstraint(name: "ck_quizzes_status", table: "Quizzes");

            migrationBuilder.DropColumn(name: "published_id", table: "Quizzes");
            migrationBuilder.DropColumn(name: "original_quiz_id", table: "Quizzes");
            migrationBuilder.DropColumn(name: "has_unpublished_changes", table: "Quizzes");
            migrationBuilder.DropColumn(name: "PublishedId", table: "Results");
            migrationBuilder.DropColumn(name: "PublishedId", table: "QuizSessions");
            migrationBuilder.RenameColumn(name: "published_on", table: "Quizzes", newName: "PublishedAt");

            migrationBuilder.AddColumn<int>(name: "DraftCategoryId", table: "Quizzes", type: "integer", nullable: true);
            migrationBuilder.AddColumn<string[]>(name: "DraftImageUrls", table: "Quizzes", type: "text[]", nullable: false,
                defaultValue: Array.Empty<string>());
            migrationBuilder.AddColumn<string>(name: "PendingDraft", table: "Quizzes", type: "jsonb", nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_status",
                table: "Quizzes",
                sql: "\"Status\" IN ('Draft', 'Published', 'Archived')");
            migrationBuilder.CreateIndex(name: "ux_quizzes_slug", table: "Quizzes", column: "Slug", unique: true);
            migrationBuilder.CreateIndex(name: "ix_quizzes_draft_category_id", table: "Quizzes", column: "DraftCategoryId");
            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_categories_draft_category_id",
                table: "Quizzes",
                column: "DraftCategoryId",
                principalTable: "Categories",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddUniqueConstraint(name: "ak_results_id_quiz_id", table: "Results", columns: new[] { "Id", "QuizId" });
            migrationBuilder.AddUniqueConstraint(name: "ak_quiz_sessions_id_quiz_id", table: "QuizSessions", columns: new[] { "Id", "QuizId" });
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
            migrationBuilder.Sql("""
                ALTER TABLE "ResultAnswers"
                    ALTER CONSTRAINT "fk_result_answers_questions_question_id_quiz_id" DEFERRABLE INITIALLY DEFERRED;
                ALTER TABLE "QuizSessionAnswers"
                    ALTER CONSTRAINT "fk_quiz_session_answers_questions_question_id_quiz_id" DEFERRABLE INITIALLY DEFERRED;
                """);
        }
    }
}
