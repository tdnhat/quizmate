using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace QuizMate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InitialV2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Quizzes_Categories_CategoryId",
                table: "Quizzes");

            migrationBuilder.DropTable(
                name: "Categories");

            migrationBuilder.DropIndex(
                name: "IX_Quizzes_CategoryId",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "IX_Quizzes_OwnerId",
                table: "Quizzes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_questions_question_type",
                table: "Questions");

            migrationBuilder.DropIndex(
                name: "ux_asp_net_users_normalized_email",
                table: "AspNetUsers");

            migrationBuilder.RenameColumn(
                name: "CategoryId",
                table: "Quizzes",
                newName: "subject_id");

            migrationBuilder.AlterColumn<decimal>(
                name: "Score",
                table: "Results",
                type: "numeric(8,2)",
                precision: 8,
                scale: 2,
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<decimal>(
                name: "MaxScore",
                table: "Results",
                type: "numeric(8,2)",
                precision: 8,
                scale: 2,
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<int>(
                name: "assignment_id",
                table: "Results",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "source",
                table: "Results",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AlterColumn<decimal>(
                name: "EarnedPoints",
                table: "ResultAnswers",
                type: "numeric(8,2)",
                precision: 8,
                scale: 2,
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<int>(
                name: "AnswerId",
                table: "ResultAnswers",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<string>(
                name: "submitted_payload",
                table: "ResultAnswers",
                type: "jsonb",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "curriculum_id",
                table: "Quizzes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "education_stage",
                table: "Quizzes",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "grade_id",
                table: "Quizzes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "primary_topic_id",
                table: "Quizzes",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "audio_url",
                table: "Questions",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "cognitive_level",
                table: "Questions",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "content_format",
                table: "Questions",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "grading_config",
                table: "Questions",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "topic_id",
                table: "Questions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "default_persona",
                table: "AspNetUsers",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<bool>(
                name: "is_managed_child",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "preferred_locale",
                table: "AspNetUsers",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "match_text",
                table: "Answers",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "order_index",
                table: "Answers",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "curriculums",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    country_code = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: true),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_curriculums", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "parent_student_links",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    parent_id = table.Column<int>(type: "integer", nullable: false),
                    student_id = table.Column<int>(type: "integer", nullable: true),
                    link_type = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    invite_code = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    invite_expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    linked_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_parent_student_links", x => x.id);
                    table.CheckConstraint("ck_parent_student_links_not_self", "\"student_id\" IS NULL OR \"parent_id\" <> \"student_id\"");
                    table.CheckConstraint("ck_parent_student_links_status", "\"status\" IN ('Pending', 'Active', 'Revoked')");
                    table.CheckConstraint("ck_parent_student_links_type", "\"link_type\" IN ('Invited', 'ManagedChild')");
                    table.ForeignKey(
                        name: "fk_parent_student_links_asp_net_users_parent_id",
                        column: x => x.parent_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_parent_student_links_asp_net_users_student_id",
                        column: x => x.student_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "teacher_profiles",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    bio = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    specialization = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    organization_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_teacher_profiles", x => x.id);
                    table.ForeignKey(
                        name: "fk_teacher_profiles_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "grades",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    curriculum_id = table.Column<int>(type: "integer", nullable: false),
                    education_stage = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    slug = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_grades", x => x.id);
                    table.CheckConstraint("ck_grades_education_stage", "\"education_stage\" IN ('Primary', 'LowerSecondary', 'UpperSecondary', 'HigherEd', 'Professional')");
                    table.ForeignKey(
                        name: "fk_grades_curriculums_curriculum_id",
                        column: x => x.curriculum_id,
                        principalTable: "curriculums",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "student_profiles",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    education_stage = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    curriculum_id = table.Column<int>(type: "integer", nullable: true),
                    grade_id = table.Column<int>(type: "integer", nullable: true),
                    learning_goal = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_student_profiles", x => x.id);
                    table.CheckConstraint("ck_student_profiles_education_stage", "\"education_stage\" IS NULL OR \"education_stage\" IN ('Primary', 'LowerSecondary', 'UpperSecondary', 'HigherEd', 'Professional')");
                    table.ForeignKey(
                        name: "fk_student_profiles_asp_net_users_user_id",
                        column: x => x.user_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_student_profiles_curriculums_curriculum_id",
                        column: x => x.curriculum_id,
                        principalTable: "curriculums",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_student_profiles_grades_grade_id",
                        column: x => x.grade_id,
                        principalTable: "grades",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "subjects",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    grade_id = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    slug = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    icon = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    color_preset = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    is_featured = table.Column<bool>(type: "boolean", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subjects", x => x.id);
                    table.ForeignKey(
                        name: "fk_subjects_grades_grade_id",
                        column: x => x.grade_id,
                        principalTable: "grades",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "topics",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    subject_id = table.Column<int>(type: "integer", nullable: false),
                    parent_topic_id = table.Column<int>(type: "integer", nullable: true),
                    name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    slug = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    is_official = table.Column<bool>(type: "boolean", nullable: false),
                    owner_id = table.Column<int>(type: "integer", nullable: true),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_topics", x => x.id);
                    table.CheckConstraint("ck_topics_ownership", "(\"is_official\" = true AND \"owner_id\" IS NULL) OR (\"is_official\" = false AND \"owner_id\" IS NOT NULL)");
                    table.ForeignKey(
                        name: "fk_topics_asp_net_users_owner_id",
                        column: x => x.owner_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_topics_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_topics_topics_parent_topic_id",
                        column: x => x.parent_topic_id,
                        principalTable: "topics",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "question_bank_items",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    owner_id = table.Column<int>(type: "integer", nullable: false),
                    is_public = table.Column<bool>(type: "boolean", nullable: false),
                    subject_id = table.Column<int>(type: "integer", nullable: false),
                    topic_id = table.Column<int>(type: "integer", nullable: true),
                    cognitive_level = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    question_type = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    content_format = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    text = table.Column<string>(type: "text", nullable: false),
                    points = table.Column<int>(type: "integer", nullable: false),
                    time_limit_seconds = table.Column<int>(type: "integer", nullable: true),
                    image_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    audio_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    explanation = table.Column<string>(type: "text", nullable: true),
                    grading_config = table.Column<string>(type: "jsonb", nullable: true),
                    tags = table.Column<List<string>>(type: "text[]", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_question_bank_items", x => x.id);
                    table.CheckConstraint("ck_question_bank_items_cognitive_level", "\"cognitive_level\" IN ('Remember', 'Understand', 'Apply', 'Analyze')");
                    table.CheckConstraint("ck_question_bank_items_content_format", "\"content_format\" IN ('PlainText', 'MarkdownLatex')");
                    table.CheckConstraint("ck_question_bank_items_points", "\"points\" >= 1");
                    table.CheckConstraint("ck_question_bank_items_question_type", "\"question_type\" IN ('SingleChoice', 'MultipleChoice', 'TrueFalse', 'FillInTheBlank', 'Matching', 'Ordering')");
                    table.CheckConstraint("ck_question_bank_items_time_limit_seconds", "\"time_limit_seconds\" IS NULL OR (\"time_limit_seconds\" BETWEEN 5 AND 600)");
                    table.ForeignKey(
                        name: "fk_question_bank_items_asp_net_users_owner_id",
                        column: x => x.owner_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_question_bank_items_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_question_bank_items_topics_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topics",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "question_bank_answers",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    question_bank_item_id = table.Column<int>(type: "integer", nullable: false),
                    text = table.Column<string>(type: "text", nullable: false),
                    match_text = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    order_index = table.Column<int>(type: "integer", nullable: true),
                    is_correct = table.Column<bool>(type: "boolean", nullable: false),
                    explanation = table.Column<string>(type: "text", nullable: true),
                    index = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_question_bank_answers", x => x.id);
                    table.CheckConstraint("ck_question_bank_answers_index", "\"index\" >= 0");
                    table.ForeignKey(
                        name: "fk_question_bank_answers_item_id",
                        column: x => x.question_bank_item_id,
                        principalTable: "question_bank_items",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "AspNetRoles",
                columns: new[] { "Id", "ConcurrencyStamp", "Name", "NormalizedName" },
                values: new object[,]
                {
                    { 3, null, "Student", "STUDENT" },
                    { 4, null, "Teacher", "TEACHER" },
                    { 5, null, "Parent", "PARENT" }
                });

            migrationBuilder.InsertData(
                table: "curriculums",
                columns: new[] { "id", "code", "country_code", "created_at", "description", "display_order", "is_active", "name", "updated_at" },
                values: new object[,]
                {
                    { 1, "VN-MOET", "VN", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc), "Standard Vietnamese K-12 curriculum by the Ministry of Education and Training.", 1, true, "Vietnam MOET Curriculum", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, "US-K12", "US", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc), "United States K-12 academic standards.", 2, true, "US K-12 Common Core", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, "GENERAL", null, new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc), "University, professional, and cross-border study tracks.", 3, true, "International & Higher Education", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.AddCheckConstraint(
                name: "ck_results_source",
                table: "Results",
                sql: "\"source\" IN ('Solo', 'Assignment', 'SmartPractice')");

            migrationBuilder.CreateIndex(
                name: "IX_Quizzes_curriculum_id",
                table: "Quizzes",
                column: "curriculum_id");

            migrationBuilder.CreateIndex(
                name: "IX_Quizzes_grade_id",
                table: "Quizzes",
                column: "grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_primary_topic_id",
                table: "Quizzes",
                column: "primary_topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_subject_stage",
                table: "Quizzes",
                columns: new[] { "subject_id", "education_stage" });

            migrationBuilder.AddCheckConstraint(
                name: "ck_quizzes_education_stage",
                table: "Quizzes",
                sql: "\"education_stage\" IN ('Primary', 'LowerSecondary', 'UpperSecondary', 'HigherEd', 'Professional')");

            migrationBuilder.CreateIndex(
                name: "ix_questions_topic_id",
                table: "Questions",
                column: "topic_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_cognitive_level",
                table: "Questions",
                sql: "\"cognitive_level\" IN ('Remember', 'Understand', 'Apply', 'Analyze')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_content_format",
                table: "Questions",
                sql: "\"content_format\" IN ('PlainText', 'MarkdownLatex')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_question_type",
                table: "Questions",
                sql: "\"QuestionType\" IN ('SingleChoice', 'MultipleChoice', 'TrueFalse', 'FillInTheBlank', 'Matching', 'Ordering')");

            migrationBuilder.CreateIndex(
                name: "ux_asp_net_users_normalized_email",
                table: "AspNetUsers",
                column: "NormalizedEmail",
                unique: true,
                filter: "\"NormalizedEmail\" IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_asp_net_users_default_persona",
                table: "AspNetUsers",
                sql: "\"default_persona\" IN ('Student', 'Teacher', 'Parent', 'Admin')");

            migrationBuilder.CreateIndex(
                name: "ix_curriculums_display_order",
                table: "curriculums",
                column: "display_order");

            migrationBuilder.CreateIndex(
                name: "ux_curriculums_code",
                table: "curriculums",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_grades_curriculum_id_display_order",
                table: "grades",
                columns: new[] { "curriculum_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "ix_grades_education_stage",
                table: "grades",
                column: "education_stage");

            migrationBuilder.CreateIndex(
                name: "ux_grades_curriculum_id_code",
                table: "grades",
                columns: new[] { "curriculum_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_grades_curriculum_id_slug",
                table: "grades",
                columns: new[] { "curriculum_id", "slug" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_parent_student_links_student_status",
                table: "parent_student_links",
                columns: new[] { "student_id", "status" });

            migrationBuilder.CreateIndex(
                name: "ux_parent_student_links_active_pair",
                table: "parent_student_links",
                columns: new[] { "parent_id", "student_id" },
                unique: true,
                filter: "\"status\" = 'Active'");

            migrationBuilder.CreateIndex(
                name: "ux_parent_student_links_invite_code",
                table: "parent_student_links",
                column: "invite_code",
                unique: true,
                filter: "\"invite_code\" IS NOT NULL AND \"status\" = 'Pending'");

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_answers_item_index",
                table: "question_bank_answers",
                columns: new[] { "question_bank_item_id", "index" });

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_items_owner_subject_topic",
                table: "question_bank_items",
                columns: new[] { "owner_id", "subject_id", "topic_id" });

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_items_public_subject_topic",
                table: "question_bank_items",
                columns: new[] { "subject_id", "topic_id", "cognitive_level" },
                filter: "\"is_public\" = true");

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_items_tags",
                table: "question_bank_items",
                column: "tags")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.CreateIndex(
                name: "IX_question_bank_items_topic_id",
                table: "question_bank_items",
                column: "topic_id");

            migrationBuilder.CreateIndex(
                name: "IX_student_profiles_curriculum_id",
                table: "student_profiles",
                column: "curriculum_id");

            migrationBuilder.CreateIndex(
                name: "IX_student_profiles_grade_id",
                table: "student_profiles",
                column: "grade_id");

            migrationBuilder.CreateIndex(
                name: "ux_student_profiles_user_id",
                table: "student_profiles",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_subjects_grade_id_display_order",
                table: "subjects",
                columns: new[] { "grade_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "ux_subjects_grade_id_slug",
                table: "subjects",
                columns: new[] { "grade_id", "slug" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_teacher_profiles_user_id",
                table: "teacher_profiles",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_topics_parent_topic_id",
                table: "topics",
                column: "parent_topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_topics_subject_parent_order",
                table: "topics",
                columns: new[] { "subject_id", "parent_topic_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "ux_topics_custom_owner_subject_slug",
                table: "topics",
                columns: new[] { "owner_id", "subject_id", "slug" },
                unique: true,
                filter: "\"is_official\" = false");

            migrationBuilder.CreateIndex(
                name: "ux_topics_official_subject_slug",
                table: "topics",
                columns: new[] { "subject_id", "slug" },
                unique: true,
                filter: "\"is_official\" = true");

            migrationBuilder.AddForeignKey(
                name: "fk_questions_topics_topic_id",
                table: "Questions",
                column: "topic_id",
                principalTable: "topics",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_curriculums_curriculum_id",
                table: "Quizzes",
                column: "curriculum_id",
                principalTable: "curriculums",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_grades_grade_id",
                table: "Quizzes",
                column: "grade_id",
                principalTable: "grades",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_subjects_subject_id",
                table: "Quizzes",
                column: "subject_id",
                principalTable: "subjects",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_quizzes_topics_primary_topic_id",
                table: "Quizzes",
                column: "primary_topic_id",
                principalTable: "topics",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_questions_topics_topic_id",
                table: "Questions");

            migrationBuilder.DropForeignKey(
                name: "fk_quizzes_curriculums_curriculum_id",
                table: "Quizzes");

            migrationBuilder.DropForeignKey(
                name: "fk_quizzes_grades_grade_id",
                table: "Quizzes");

            migrationBuilder.DropForeignKey(
                name: "fk_quizzes_subjects_subject_id",
                table: "Quizzes");

            migrationBuilder.DropForeignKey(
                name: "fk_quizzes_topics_primary_topic_id",
                table: "Quizzes");

            migrationBuilder.DropTable(
                name: "parent_student_links");

            migrationBuilder.DropTable(
                name: "question_bank_answers");

            migrationBuilder.DropTable(
                name: "student_profiles");

            migrationBuilder.DropTable(
                name: "teacher_profiles");

            migrationBuilder.DropTable(
                name: "question_bank_items");

            migrationBuilder.DropTable(
                name: "topics");

            migrationBuilder.DropTable(
                name: "subjects");

            migrationBuilder.DropTable(
                name: "grades");

            migrationBuilder.DropTable(
                name: "curriculums");

            migrationBuilder.DropCheckConstraint(
                name: "ck_results_source",
                table: "Results");

            migrationBuilder.DropIndex(
                name: "IX_Quizzes_curriculum_id",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "IX_Quizzes_grade_id",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "ix_quizzes_primary_topic_id",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "ix_quizzes_subject_stage",
                table: "Quizzes");

            migrationBuilder.DropCheckConstraint(
                name: "ck_quizzes_education_stage",
                table: "Quizzes");

            migrationBuilder.DropIndex(
                name: "ix_questions_topic_id",
                table: "Questions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_questions_cognitive_level",
                table: "Questions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_questions_content_format",
                table: "Questions");

            migrationBuilder.DropCheckConstraint(
                name: "ck_questions_question_type",
                table: "Questions");

            migrationBuilder.DropIndex(
                name: "ux_asp_net_users_normalized_email",
                table: "AspNetUsers");

            migrationBuilder.DropCheckConstraint(
                name: "ck_asp_net_users_default_persona",
                table: "AspNetUsers");

            migrationBuilder.DeleteData(
                table: "AspNetRoles",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "AspNetRoles",
                keyColumn: "Id",
                keyValue: 4);

            migrationBuilder.DeleteData(
                table: "AspNetRoles",
                keyColumn: "Id",
                keyValue: 5);

            migrationBuilder.DropColumn(
                name: "assignment_id",
                table: "Results");

            migrationBuilder.DropColumn(
                name: "source",
                table: "Results");

            migrationBuilder.DropColumn(
                name: "submitted_payload",
                table: "ResultAnswers");

            migrationBuilder.DropColumn(
                name: "curriculum_id",
                table: "Quizzes");

            migrationBuilder.DropColumn(
                name: "education_stage",
                table: "Quizzes");

            migrationBuilder.DropColumn(
                name: "grade_id",
                table: "Quizzes");

            migrationBuilder.DropColumn(
                name: "primary_topic_id",
                table: "Quizzes");

            migrationBuilder.DropColumn(
                name: "audio_url",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "cognitive_level",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "content_format",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "grading_config",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "topic_id",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "default_persona",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "is_managed_child",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "preferred_locale",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "match_text",
                table: "Answers");

            migrationBuilder.DropColumn(
                name: "order_index",
                table: "Answers");

            migrationBuilder.RenameColumn(
                name: "subject_id",
                table: "Quizzes",
                newName: "CategoryId");

            migrationBuilder.AlterColumn<int>(
                name: "Score",
                table: "Results",
                type: "integer",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(8,2)",
                oldPrecision: 8,
                oldScale: 2);

            migrationBuilder.AlterColumn<int>(
                name: "MaxScore",
                table: "Results",
                type: "integer",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(8,2)",
                oldPrecision: 8,
                oldScale: 2);

            migrationBuilder.AlterColumn<int>(
                name: "EarnedPoints",
                table: "ResultAnswers",
                type: "integer",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(8,2)",
                oldPrecision: 8,
                oldScale: 2);

            migrationBuilder.AlterColumn<int>(
                name: "AnswerId",
                table: "ResultAnswers",
                type: "integer",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.CreateTable(
                name: "Categories",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ParentCategoryId = table.Column<int>(type: "integer", nullable: true),
                    ColorPreset = table.Column<string>(type: "text", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    Icon = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    Image = table.Column<string>(type: "text", nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    IsFeatured = table.Column<bool>(type: "boolean", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Slug = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Categories", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Categories_Categories_ParentCategoryId",
                        column: x => x.ParentCategoryId,
                        principalTable: "Categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "Categories",
                columns: new[] { "Id", "ColorPreset", "CreatedAt", "Description", "DisplayOrder", "Icon", "Image", "IsActive", "IsFeatured", "Name", "ParentCategoryId", "Slug" },
                values: new object[,]
                {
                    { 1, "blue", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4129), "Quizzes about programming languages, concepts, and software development.", 0, null, null, true, false, "Programming", null, "programming" },
                    { 2, "indigo", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4136), "Theoretical computer science, algorithms, data structures, and computing concepts.", 0, null, null, true, false, "Computer Science", null, "computer-science" },
                    { 3, "teal", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4145), "Quizzes covering various mathematical concepts, from algebra to calculus.", 0, null, null, true, false, "Mathematics", null, "mathematics" },
                    { 4, "green", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4153), "General science topics including physics, chemistry, and biology.", 0, null, null, true, false, "Science", null, "science" },
                    { 5, "orange", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4162), "Historical events, figures, and time periods from around the world.", 0, null, null, true, false, "History", null, "history" },
                    { 6, "sky", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4185), "Frontend, backend, and full-stack web development topics.", 0, null, null, true, false, "Web Development", null, "web-dev" },
                    { 7, "purple", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4195), "Data analysis, machine learning, and statistical methods.", 0, null, null, true, false, "Data Science", null, "data-science" },
                    { 8, "violet", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4264), "AI concepts, machine learning, neural networks, and their applications.", 0, null, null, true, false, "Artificial Intelligence", null, "ai" },
                    { 9, "emerald", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4273), "iOS, Android, and cross-platform mobile development.", 0, null, null, true, false, "Mobile Development", null, "mobile-dev" },
                    { 10, "red", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4283), "Computer security, network security, and ethical hacking.", 0, null, null, true, false, "Cybersecurity", null, "cybersecurity" },
                    { 11, "slate", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4291), "Business concepts, management theories, and organizational behavior.", 0, null, null, true, false, "Business & Management", null, "business" },
                    { 12, "green", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4300), "Personal finance, investing, accounting, and financial markets.", 0, null, null, true, false, "Finance", null, "finance" },
                    { 13, "pink", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4308), "Marketing strategies, consumer behavior, and advertising techniques.", 0, null, null, true, false, "Marketing", null, "marketing" },
                    { 14, "yellow", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4320), "Startup concepts, business models, and entrepreneurial mindset.", 0, null, null, true, false, "Entrepreneurship", null, "entrepreneurship" },
                    { 15, "red", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4329), "Film history, TV shows, actors, directors, and cinema trivia.", 0, null, null, true, false, "Movies & TV", null, "movies" },
                    { 16, "purple", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4336), "Musical genres, artists, bands, instruments, and music theory.", 0, null, null, true, false, "Music", null, "music" },
                    { 17, "lime", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4345), "Video games, gaming platforms, game development, and gaming culture.", 0, null, null, true, false, "Gaming", null, "gaming" },
                    { 18, "blue", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4355), "Various sports, athletes, championships, and sporting events.", 0, null, null, true, false, "Sports", null, "sports" },
                    { 19, "teal", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4363), "Diverse topics testing overall knowledge and trivia.", 0, null, null, true, false, "General Knowledge", null, "general-knowledge" },
                    { 20, "indigo", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4372), "Vocabulary, grammar, and linguistic concepts from various languages.", 0, null, null, true, false, "Languages", null, "language" },
                    { 21, "emerald", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4380), "Countries, capitals, natural features, and global geography.", 0, null, null, true, false, "Geography", null, "geography" },
                    { 22, "orange", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4390), "Culinary arts, cuisine, ingredients, and cooking techniques.", 0, null, null, true, false, "Food & Cooking", null, "food-cooking" },
                    { 23, "violet", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4395), "Fine arts, design principles, art history, and creative techniques.", 0, null, null, true, false, "Art & Design", null, "art-design" },
                    { 24, "yellow", new DateTime(2025, 4, 20, 16, 34, 22, 349, DateTimeKind.Utc).AddTicks(4403), "Books, authors, literary genres, and famous works.", 0, null, null, true, false, "Literature", null, "literature" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_Quizzes_CategoryId",
                table: "Quizzes",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_Quizzes_OwnerId",
                table: "Quizzes",
                column: "OwnerId");

            migrationBuilder.AddCheckConstraint(
                name: "ck_questions_question_type",
                table: "Questions",
                sql: "\"QuestionType\" IN ('SingleChoice', 'TrueFalse')");

            migrationBuilder.CreateIndex(
                name: "ux_asp_net_users_normalized_email",
                table: "AspNetUsers",
                column: "NormalizedEmail",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_categories_parent_display_order",
                table: "Categories",
                columns: new[] { "ParentCategoryId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "ux_categories_slug",
                table: "Categories",
                column: "Slug",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Quizzes_Categories_CategoryId",
                table: "Quizzes",
                column: "CategoryId",
                principalTable: "Categories",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
