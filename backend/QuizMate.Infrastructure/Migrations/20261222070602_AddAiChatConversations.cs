using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAiChatConversations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ai_conversation",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    mode = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    quiz_id = table.Column<int>(type: "integer", nullable: true),
                    topic_id = table.Column<int>(type: "integer", nullable: true),
                    result_id = table.Column<int>(type: "integer", nullable: true),
                    mistake_entry_id = table.Column<int>(type: "integer", nullable: true),
                    is_archived = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ai_conversation", x => x.id);
                    table.CheckConstraint("ck_ai_conversation_mode", "\"mode\" IN ('StudioCopilot', 'StudyTutor')");
                    table.ForeignKey(
                        name: "fk_ai_conversation_mistake_entries_mistake_entry_id",
                        column: x => x.mistake_entry_id,
                        principalTable: "mistake_entry",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_ai_conversation_quizzes_quiz_id",
                        column: x => x.quiz_id,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_ai_conversation_results_result_id",
                        column: x => x.result_id,
                        principalTable: "result",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_ai_conversation_topics_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_ai_conversation_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ai_message",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    conversation_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    content = table.Column<string>(type: "character varying(32000)", maxLength: 32000, nullable: false),
                    proposal_json = table.Column<string>(type: "jsonb", nullable: true),
                    proposal_status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    input_tokens = table.Column<int>(type: "integer", nullable: true),
                    output_tokens = table.Column<int>(type: "integer", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ai_message", x => x.id);
                    table.CheckConstraint("ck_ai_message_proposal_status", "\"proposal_status\" IN ('None', 'Pending', 'Applied', 'Dismissed')");
                    table.CheckConstraint("ck_ai_message_role", "\"role\" IN ('User', 'Assistant')");
                    table.ForeignKey(
                        name: "fk_ai_message_ai_conversation_conversation_id",
                        column: x => x.conversation_id,
                        principalTable: "ai_conversation",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ai_conversation_mistake_entry_id",
                table: "ai_conversation",
                column: "mistake_entry_id");

            migrationBuilder.CreateIndex(
                name: "IX_ai_conversation_quiz_id",
                table: "ai_conversation",
                column: "quiz_id");

            migrationBuilder.CreateIndex(
                name: "IX_ai_conversation_result_id",
                table: "ai_conversation",
                column: "result_id");

            migrationBuilder.CreateIndex(
                name: "IX_ai_conversation_topic_id",
                table: "ai_conversation",
                column: "topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_ai_conversation_user_id_is_archived_updated_at",
                table: "ai_conversation",
                columns: new[] { "user_id", "is_archived", "updated_at" });

            migrationBuilder.CreateIndex(
                name: "ix_ai_conversation_user_id_quiz_id",
                table: "ai_conversation",
                columns: new[] { "user_id", "quiz_id" });

            migrationBuilder.CreateIndex(
                name: "ix_ai_message_conversation_id_created_at",
                table: "ai_message",
                columns: new[] { "conversation_id", "created_at" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ai_message");

            migrationBuilder.DropTable(
                name: "ai_conversation");
        }
    }
}
