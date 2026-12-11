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
            migrationBuilder.CreateTable(
                name: "AspNetRoles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    NormalizedName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    ConcurrencyStamp = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetRoles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUsers",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AvatarUrl = table.Column<string>(type: "text", nullable: false),
                    DisplayName = table.Column<string>(type: "text", nullable: false),
                    default_persona = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    is_managed_child = table.Column<bool>(type: "boolean", nullable: false),
                    preferred_locale = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UserName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    NormalizedUserName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    Email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    NormalizedEmail = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    EmailConfirmed = table.Column<bool>(type: "boolean", nullable: false),
                    PasswordHash = table.Column<string>(type: "text", nullable: true),
                    SecurityStamp = table.Column<string>(type: "text", nullable: true),
                    ConcurrencyStamp = table.Column<string>(type: "text", nullable: true),
                    PhoneNumber = table.Column<string>(type: "text", nullable: true),
                    PhoneNumberConfirmed = table.Column<bool>(type: "boolean", nullable: false),
                    TwoFactorEnabled = table.Column<bool>(type: "boolean", nullable: false),
                    LockoutEnd = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    LockoutEnabled = table.Column<bool>(type: "boolean", nullable: false),
                    AccessFailedCount = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetUsers", x => x.Id);
                    table.CheckConstraint("ck_asp_net_users_default_persona", "\"default_persona\" IN ('Student', 'Teacher', 'Parent', 'Admin')");
                });

            migrationBuilder.CreateTable(
                name: "curriculum",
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
                name: "AspNetRoleClaims",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RoleId = table.Column<int>(type: "integer", nullable: false),
                    ClaimType = table.Column<string>(type: "text", nullable: true),
                    ClaimValue = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetRoleClaims", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AspNetRoleClaims_AspNetRoles_RoleId",
                        column: x => x.RoleId,
                        principalTable: "AspNetRoles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserClaims",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    ClaimType = table.Column<string>(type: "text", nullable: true),
                    ClaimValue = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetUserClaims", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AspNetUserClaims_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserLogins",
                columns: table => new
                {
                    LoginProvider = table.Column<string>(type: "text", nullable: false),
                    ProviderKey = table.Column<string>(type: "text", nullable: false),
                    ProviderDisplayName = table.Column<string>(type: "text", nullable: true),
                    UserId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetUserLogins", x => new { x.LoginProvider, x.ProviderKey });
                    table.ForeignKey(
                        name: "FK_AspNetUserLogins_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserRoles",
                columns: table => new
                {
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    RoleId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetUserRoles", x => new { x.UserId, x.RoleId });
                    table.ForeignKey(
                        name: "FK_AspNetUserRoles_AspNetRoles_RoleId",
                        column: x => x.RoleId,
                        principalTable: "AspNetRoles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AspNetUserRoles_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AspNetUserTokens",
                columns: table => new
                {
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    LoginProvider = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Value = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AspNetUserTokens", x => new { x.UserId, x.LoginProvider, x.Name });
                    table.ForeignKey(
                        name: "FK_AspNetUserTokens_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "parent_student_link",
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
                name: "parent_weekly_digest",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    parent_id = table.Column<int>(type: "integer", nullable: false),
                    student_id = table.Column<int>(type: "integer", nullable: false),
                    week_start_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    week_end_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    total_study_seconds = table.Column<int>(type: "integer", nullable: false),
                    quizzes_completed = table.Column<int>(type: "integer", nullable: false),
                    assignments_completed = table.Column<int>(type: "integer", nullable: false),
                    average_pass_rate = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    summary_json = table.Column<string>(type: "jsonb", nullable: false),
                    is_read = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_parent_weekly_digest", x => x.id);
                    table.ForeignKey(
                        name: "fk_parent_weekly_digest_asp_net_users_parent_id",
                        column: x => x.parent_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_parent_weekly_digest_asp_net_users_student_id",
                        column: x => x.student_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "teacher_profile",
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
                name: "grade",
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
                        principalTable: "curriculum",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "student_profile",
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
                        principalTable: "curriculum",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_student_profiles_grades_grade_id",
                        column: x => x.grade_id,
                        principalTable: "grade",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "subject",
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
                        principalTable: "grade",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "classroom",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    teacher_id = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    education_stage = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    curriculum_id = table.Column<int>(type: "integer", nullable: true),
                    grade_id = table.Column<int>(type: "integer", nullable: true),
                    subject_id = table.Column<int>(type: "integer", nullable: true),
                    join_code = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    require_approval = table.Column<bool>(type: "boolean", nullable: false),
                    is_archived = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_classrooms", x => x.id);
                    table.CheckConstraint("ck_classrooms_education_stage", "\"education_stage\" IN ('Primary', 'LowerSecondary', 'UpperSecondary', 'HigherEd', 'Professional')");
                    table.ForeignKey(
                        name: "fk_classrooms_asp_net_users_teacher_id",
                        column: x => x.teacher_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_classrooms_curriculums_curriculum_id",
                        column: x => x.curriculum_id,
                        principalTable: "curriculum",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_classrooms_grades_grade_id",
                        column: x => x.grade_id,
                        principalTable: "grade",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_classrooms_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subject",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "topic",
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
                        principalTable: "subject",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_topics_topics_parent_topic_id",
                        column: x => x.parent_topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "classroom_group",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    classroom_id = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_classroom_groups", x => x.id);
                    table.ForeignKey(
                        name: "fk_classroom_groups_classrooms_classroom_id",
                        column: x => x.classroom_id,
                        principalTable: "classroom",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "classroom_member",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    classroom_id = table.Column<int>(type: "integer", nullable: false),
                    student_id = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    joined_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    removed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_classroom_members", x => x.id);
                    table.CheckConstraint("ck_classroom_members_status", "\"status\" IN ('Pending', 'Active', 'Removed')");
                    table.ForeignKey(
                        name: "fk_classroom_members_asp_net_users_student_id",
                        column: x => x.student_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_classroom_members_classrooms_classroom_id",
                        column: x => x.classroom_id,
                        principalTable: "classroom",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "question_bank_item",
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
                        principalTable: "subject",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_question_bank_items_topics_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "quiz",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "text", nullable: true),
                    OwnerId = table.Column<int>(type: "integer", nullable: false),
                    education_stage = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    curriculum_id = table.Column<int>(type: "integer", nullable: true),
                    grade_id = table.Column<int>(type: "integer", nullable: true),
                    subject_id = table.Column<int>(type: "integer", nullable: false),
                    primary_topic_id = table.Column<int>(type: "integer", nullable: true),
                    Slug = table.Column<string>(type: "text", nullable: false),
                    Thumbnail = table.Column<string>(type: "text", nullable: true),
                    TimeMinutes = table.Column<int>(type: "integer", nullable: true),
                    Difficulty = table.Column<string>(type: "text", nullable: false),
                    PassingScore = table.Column<int>(type: "integer", nullable: false),
                    IsPublic = table.Column<bool>(type: "boolean", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    Tags = table.Column<List<string>>(type: "text[]", nullable: false),
                    published_on = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    published_id = table.Column<int>(type: "integer", nullable: true),
                    original_quiz_id = table.Column<int>(type: "integer", nullable: true),
                    has_unpublished_changes = table.Column<bool>(type: "boolean", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_quiz", x => x.Id);
                    table.CheckConstraint("ck_quizzes_difficulty", "\"Difficulty\" IN ('Beginner', 'Intermediate', 'Advanced')");
                    table.CheckConstraint("ck_quizzes_education_stage", "\"education_stage\" IN ('Primary', 'LowerSecondary', 'UpperSecondary', 'HigherEd', 'Professional')");
                    table.CheckConstraint("ck_quizzes_passing_score", "\"PassingScore\" BETWEEN 0 AND 100");
                    table.CheckConstraint("ck_quizzes_published_copy", "(\"Status\" = 'PublishedCopy') = (original_quiz_id IS NOT NULL) AND (\"Status\" <> 'PublishedCopy' OR (published_id IS NULL AND published_on IS NOT NULL))");
                    table.CheckConstraint("ck_quizzes_status", "\"Status\" IN ('Draft', 'Published', 'Archived', 'PublishedCopy')");
                    table.CheckConstraint("ck_quizzes_time_minutes", "\"TimeMinutes\" >= 0");
                    table.ForeignKey(
                        name: "FK_quiz_AspNetUsers_OwnerId",
                        column: x => x.OwnerId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "fk_quizzes_curriculums_curriculum_id",
                        column: x => x.curriculum_id,
                        principalTable: "curriculum",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_quizzes_grades_grade_id",
                        column: x => x.grade_id,
                        principalTable: "grade",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_quizzes_original_quiz",
                        column: x => x.original_quiz_id,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_quizzes_published_quiz",
                        column: x => x.published_id,
                        principalTable: "quiz",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "fk_quizzes_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subject",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_quizzes_topics_primary_topic_id",
                        column: x => x.primary_topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "student_topic_mastery",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    student_id = table.Column<int>(type: "integer", nullable: false),
                    subject_id = table.Column<int>(type: "integer", nullable: false),
                    topic_id = table.Column<int>(type: "integer", nullable: false),
                    cognitive_level = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    total_attempted = table.Column<int>(type: "integer", nullable: false),
                    total_correct = table.Column<int>(type: "integer", nullable: false),
                    weighted_score = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    mastery_score = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    last_practiced_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_student_topic_mastery", x => x.id);
                    table.CheckConstraint("ck_student_topic_mastery_cognitive_level", "\"cognitive_level\" IN ('Remember', 'Understand', 'Apply', 'Analyze')");
                    table.CheckConstraint("ck_student_topic_mastery_score", "\"mastery_score\" BETWEEN 0 AND 100");
                    table.ForeignKey(
                        name: "fk_student_topic_mastery_asp_net_users_student_id",
                        column: x => x.student_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_student_topic_mastery_subject_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subject",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_student_topic_mastery_topic_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "classroom_group_member",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    classroom_group_id = table.Column<int>(type: "integer", nullable: false),
                    student_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_classroom_group_members", x => x.id);
                    table.ForeignKey(
                        name: "fk_classroom_group_members_asp_net_users_student_id",
                        column: x => x.student_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_classroom_group_members_groups_group_id",
                        column: x => x.classroom_group_id,
                        principalTable: "classroom_group",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "question_bank_answer",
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
                        principalTable: "question_bank_item",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "assignment",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    classroom_id = table.Column<int>(type: "integer", nullable: false),
                    quiz_id = table.Column<int>(type: "integer", nullable: false),
                    published_id = table.Column<int>(type: "integer", nullable: false),
                    created_by_id = table.Column<int>(type: "integer", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    instructions = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    target_type = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    target_group_id = table.Column<int>(type: "integer", nullable: true),
                    target_student_ids = table.Column<List<int>>(type: "integer[]", nullable: false),
                    mode = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    start_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    due_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    max_attempts = table.Column<int>(type: "integer", nullable: true),
                    shuffle_questions = table.Column<bool>(type: "boolean", nullable: false),
                    shuffle_answers = table.Column<bool>(type: "boolean", nullable: false),
                    show_correct_answers_after_due = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_assignment", x => x.id);
                    table.CheckConstraint("ck_assignment_max_attempts", "\"max_attempts\" IS NULL OR \"max_attempts\" >= 1");
                    table.CheckConstraint("ck_assignment_mode", "\"mode\" IN ('Practice', 'Exam')");
                    table.CheckConstraint("ck_assignment_status", "\"status\" IN ('Published', 'Closed')");
                    table.CheckConstraint("ck_assignment_target_type", "\"target_type\" IN ('WholeClass', 'Group', 'SelectedStudents')");
                    table.ForeignKey(
                        name: "fk_assignment_asp_net_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_assignment_classroom_classroom_id",
                        column: x => x.classroom_id,
                        principalTable: "classroom",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_assignment_classroom_group_target_group_id",
                        column: x => x.target_group_id,
                        principalTable: "classroom_group",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_assignment_quiz_published_id",
                        column: x => x.published_id,
                        principalTable: "quiz",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "fk_assignment_quiz_quiz_id",
                        column: x => x.quiz_id,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "question",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Text = table.Column<string>(type: "text", nullable: false),
                    QuestionType = table.Column<string>(type: "text", nullable: false),
                    Points = table.Column<int>(type: "integer", nullable: false),
                    TimeLimitSeconds = table.Column<int>(type: "integer", nullable: true),
                    ImageUrl = table.Column<string>(type: "text", nullable: true),
                    audio_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    Explanation = table.Column<string>(type: "text", nullable: true),
                    topic_id = table.Column<int>(type: "integer", nullable: true),
                    cognitive_level = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    content_format = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    grading_config = table.Column<string>(type: "jsonb", nullable: true),
                    QuizId = table.Column<int>(type: "integer", nullable: false),
                    Index = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_question", x => x.Id);
                    table.UniqueConstraint("ak_questions_id_quiz_id", x => new { x.Id, x.QuizId });
                    table.CheckConstraint("ck_questions_cognitive_level", "\"cognitive_level\" IN ('Remember', 'Understand', 'Apply', 'Analyze')");
                    table.CheckConstraint("ck_questions_content_format", "\"content_format\" IN ('PlainText', 'MarkdownLatex')");
                    table.CheckConstraint("ck_questions_index", "\"Index\" >= 0");
                    table.CheckConstraint("ck_questions_points", "\"Points\" >= 1");
                    table.CheckConstraint("ck_questions_question_type", "\"QuestionType\" IN ('SingleChoice', 'MultipleChoice', 'TrueFalse', 'FillInTheBlank', 'Matching', 'Ordering')");
                    table.CheckConstraint("ck_questions_time_limit_seconds", "\"TimeLimitSeconds\" IS NULL OR (\"TimeLimitSeconds\" BETWEEN 5 AND 600)");
                    table.ForeignKey(
                        name: "FK_question_quiz_QuizId",
                        column: x => x.QuizId,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_questions_topics_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "quiz_publish_tracking",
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
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_quiz_publish_trackings", x => x.id);
                    table.CheckConstraint("ck_quiz_publish_trackings_outcome", "status <> 'Succeeded' OR published_id IS NOT NULL");
                    table.CheckConstraint("ck_quiz_publish_trackings_status", "\"status\" IN ('InProgress', 'Succeeded', 'Failed')");
                    table.ForeignKey(
                        name: "fk_quiz_publish_trackings_quizzes_published_id",
                        column: x => x.published_id,
                        principalTable: "quiz",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "fk_quiz_publish_trackings_quizzes_quiz_id",
                        column: x => x.quiz_id,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_quiz_publish_trackings_users_requested_by_id",
                        column: x => x.requested_by_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "quiz_review",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    quiz_id = table.Column<int>(type: "integer", nullable: false),
                    author_id = table.Column<int>(type: "integer", nullable: false),
                    rating = table.Column<int>(type: "integer", nullable: false),
                    comment = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_quiz_reviews", x => x.id);
                    table.CheckConstraint("ck_quiz_reviews_rating", "rating BETWEEN 1 AND 5");
                    table.ForeignKey(
                        name: "fk_quiz_reviews_quizzes_quiz_id",
                        column: x => x.quiz_id,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_quiz_reviews_users_author_id",
                        column: x => x.author_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "quiz_session",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    QuizId = table.Column<int>(type: "integer", nullable: false),
                    PublishedId = table.Column<int>(type: "integer", nullable: false),
                    HostId = table.Column<int>(type: "integer", nullable: false),
                    classroom_id = table.Column<int>(type: "integer", nullable: true),
                    StartedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    EndedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Status = table.Column<string>(type: "text", nullable: false),
                    JoinCode = table.Column<string>(type: "text", nullable: false),
                    CurrentQuestionIndex = table.Column<int>(type: "integer", nullable: false),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_quiz_session", x => x.Id);
                    table.UniqueConstraint("ak_quiz_sessions_id_published_id", x => new { x.Id, x.PublishedId });
                    table.CheckConstraint("ck_quiz_sessions_current_question_index", "\"CurrentQuestionIndex\" >= -1");
                    table.CheckConstraint("ck_quiz_sessions_status", "\"Status\" IN ('Waiting', 'Active', 'Completed')");
                    table.ForeignKey(
                        name: "FK_quiz_session_AspNetUsers_HostId",
                        column: x => x.HostId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_quiz_session_quiz_QuizId",
                        column: x => x.QuizId,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_quiz_session_classroom_classroom_id",
                        column: x => x.classroom_id,
                        principalTable: "classroom",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_quiz_sessions_published_quiz",
                        column: x => x.PublishedId,
                        principalTable: "quiz",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "saved_quiz",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    QuizId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_saved_quiz", x => x.Id);
                    table.ForeignKey(
                        name: "FK_saved_quiz_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_saved_quiz_quiz_QuizId",
                        column: x => x.QuizId,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "result",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    QuizId = table.Column<int>(type: "integer", nullable: false),
                    PublishedId = table.Column<int>(type: "integer", nullable: false),
                    source = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    assignment_id = table.Column<int>(type: "integer", nullable: true),
                    Score = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                    MaxScore = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                    CorrectAnswersCount = table.Column<int>(type: "integer", nullable: false),
                    IncorrectAnswersCount = table.Column<int>(type: "integer", nullable: false),
                    UnansweredCount = table.Column<int>(type: "integer", nullable: false),
                    AttemptedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    TimeTaken = table.Column<int>(type: "integer", nullable: false),
                    IsPassed = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_result", x => x.Id);
                    table.UniqueConstraint("ak_results_id_published_id", x => new { x.Id, x.PublishedId });
                    table.CheckConstraint("ck_results_answer_counts", "\"CorrectAnswersCount\" >= 0 AND \"IncorrectAnswersCount\" >= 0 AND \"UnansweredCount\" >= 0");
                    table.CheckConstraint("ck_results_max_score", "\"MaxScore\" >= 0");
                    table.CheckConstraint("ck_results_score", "\"Score\" BETWEEN 0 AND \"MaxScore\"");
                    table.CheckConstraint("ck_results_source", "\"source\" IN ('Solo', 'Assignment', 'SmartPractice')");
                    table.CheckConstraint("ck_results_time_taken", "\"TimeTaken\" >= 0");
                    table.ForeignKey(
                        name: "FK_result_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_result_quiz_QuizId",
                        column: x => x.QuizId,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_result_assignment_assignment_id",
                        column: x => x.assignment_id,
                        principalTable: "assignment",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_results_published_quiz",
                        column: x => x.PublishedId,
                        principalTable: "quiz",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "answer",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    QuestionId = table.Column<int>(type: "integer", nullable: false),
                    Text = table.Column<string>(type: "text", nullable: false),
                    match_text = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    order_index = table.Column<int>(type: "integer", nullable: true),
                    IsCorrect = table.Column<bool>(type: "boolean", nullable: false),
                    Explanation = table.Column<string>(type: "text", nullable: true),
                    Index = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_answer", x => x.Id);
                    table.UniqueConstraint("ak_answers_id_question_id", x => new { x.Id, x.QuestionId });
                    table.CheckConstraint("ck_answers_index", "\"Index\" >= 0");
                    table.ForeignKey(
                        name: "FK_answer_question_QuestionId",
                        column: x => x.QuestionId,
                        principalTable: "question",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "mistake_entry",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    student_id = table.Column<int>(type: "integer", nullable: false),
                    quiz_id = table.Column<int>(type: "integer", nullable: false),
                    question_id = table.Column<int>(type: "integer", nullable: false),
                    topic_id = table.Column<int>(type: "integer", nullable: true),
                    cognitive_level = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    wrong_count = table.Column<int>(type: "integer", nullable: false),
                    consecutive_correct_count = table.Column<int>(type: "integer", nullable: false),
                    is_resolved = table.Column<bool>(type: "boolean", nullable: false),
                    last_wrong_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    resolved_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_mistake_entry", x => x.id);
                    table.CheckConstraint("ck_mistake_entry_cognitive_level", "\"cognitive_level\" IN ('Remember', 'Understand', 'Apply', 'Analyze')");
                    table.ForeignKey(
                        name: "fk_mistake_entry_asp_net_users_student_id",
                        column: x => x.student_id,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_mistake_entry_question_question_id",
                        column: x => x.question_id,
                        principalTable: "question",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_mistake_entry_quiz_quiz_id",
                        column: x => x.quiz_id,
                        principalTable: "quiz",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_mistake_entry_topic_topic_id",
                        column: x => x.topic_id,
                        principalTable: "topic",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "quiz_session_participant",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    QuizSessionId = table.Column<int>(type: "integer", nullable: false),
                    UserId = table.Column<int>(type: "integer", nullable: true),
                    GuestId = table.Column<Guid>(type: "uuid", nullable: true),
                    GuestName = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    ConnectionId = table.Column<string>(type: "text", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    JoinedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LeftAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_quiz_session_participant", x => x.Id);
                    table.UniqueConstraint("ak_quiz_session_participants_id_quiz_session_id", x => new { x.Id, x.QuizSessionId });
                    table.CheckConstraint("ck_quiz_session_participants_identity", "(\"UserId\" IS NOT NULL AND \"GuestId\" IS NULL) OR (\"UserId\" IS NULL AND \"GuestId\" IS NOT NULL AND \"GuestName\" IS NOT NULL AND length(btrim(\"GuestName\")) > 0)");
                    table.ForeignKey(
                        name: "FK_quiz_session_participant_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_quiz_session_participant_quiz_session_QuizSessionId",
                        column: x => x.QuizSessionId,
                        principalTable: "quiz_session",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "result_answer",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ResultId = table.Column<int>(type: "integer", nullable: false),
                    QuizId = table.Column<int>(type: "integer", nullable: false),
                    QuestionId = table.Column<int>(type: "integer", nullable: false),
                    AnswerId = table.Column<int>(type: "integer", nullable: true),
                    submitted_payload = table.Column<string>(type: "jsonb", nullable: false),
                    IsCorrect = table.Column<bool>(type: "boolean", nullable: false),
                    EarnedPoints = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_result_answer", x => x.Id);
                    table.CheckConstraint("ck_result_answers_earned_points", "\"EarnedPoints\" >= 0");
                    table.ForeignKey(
                        name: "fk_result_answers_answers_answer_id_question_id",
                        columns: x => new { x.AnswerId, x.QuestionId },
                        principalTable: "answer",
                        principalColumns: new[] { "Id", "QuestionId" });
                    table.ForeignKey(
                        name: "fk_result_answers_questions_question_id_quiz_id",
                        columns: x => new { x.QuestionId, x.QuizId },
                        principalTable: "question",
                        principalColumns: new[] { "Id", "QuizId" });
                    table.ForeignKey(
                        name: "fk_result_answers_results_result_id_published_id",
                        columns: x => new { x.ResultId, x.QuizId },
                        principalTable: "result",
                        principalColumns: new[] { "Id", "PublishedId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "quiz_session_answer",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    QuizSessionId = table.Column<int>(type: "integer", nullable: false),
                    QuizId = table.Column<int>(type: "integer", nullable: false),
                    ParticipantId = table.Column<int>(type: "integer", nullable: false),
                    QuestionId = table.Column<int>(type: "integer", nullable: false),
                    AnswerId = table.Column<int>(type: "integer", nullable: false),
                    IsCorrect = table.Column<bool>(type: "boolean", nullable: false),
                    PointsEarned = table.Column<int>(type: "integer", nullable: false),
                    SubmittedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    TimeTaken = table.Column<TimeSpan>(type: "interval", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_quiz_session_answer", x => x.Id);
                    table.CheckConstraint("ck_quiz_session_answers_points_earned", "\"PointsEarned\" >= 0");
                    table.CheckConstraint("ck_quiz_session_answers_time_taken", "\"TimeTaken\" >= INTERVAL '0'");
                    table.ForeignKey(
                        name: "fk_quiz_session_answers_answers_answer_id_question_id",
                        columns: x => new { x.AnswerId, x.QuestionId },
                        principalTable: "answer",
                        principalColumns: new[] { "Id", "QuestionId" });
                    table.ForeignKey(
                        name: "fk_quiz_session_answers_participants_participant_id_quiz_session_id",
                        columns: x => new { x.ParticipantId, x.QuizSessionId },
                        principalTable: "quiz_session_participant",
                        principalColumns: new[] { "Id", "QuizSessionId" },
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_quiz_session_answers_questions_question_id_quiz_id",
                        columns: x => new { x.QuestionId, x.QuizId },
                        principalTable: "question",
                        principalColumns: new[] { "Id", "QuizId" });
                    table.ForeignKey(
                        name: "fk_quiz_session_answers_quiz_sessions_quiz_session_id_published_id",
                        columns: x => new { x.QuizSessionId, x.QuizId },
                        principalTable: "quiz_session",
                        principalColumns: new[] { "Id", "PublishedId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "AspNetRoles",
                columns: new[] { "Id", "ConcurrencyStamp", "Name", "NormalizedName" },
                values: new object[,]
                {
                    { 1, null, "Admin", "ADMIN" },
                    { 2, null, "User", "USER" },
                    { 3, null, "Student", "STUDENT" },
                    { 4, null, "Teacher", "TEACHER" },
                    { 5, null, "Parent", "PARENT" }
                });

            migrationBuilder.InsertData(
                table: "curriculum",
                columns: new[] { "id", "code", "country_code", "created_at", "description", "display_order", "is_active", "name", "updated_at" },
                values: new object[,]
                {
                    { 1, "VN-MOET", "VN", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc), "Standard Vietnamese K-12 curriculum by the Ministry of Education and Training.", 1, true, "Vietnam MOET Curriculum", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, "US-K12", "US", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc), "United States K-12 academic standards.", 2, true, "US K-12 Common Core", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, "GENERAL", null, new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc), "University, professional, and cross-border study tracks.", 3, true, "International & Higher Education", new DateTime(2026, 12, 10, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.CreateIndex(
                name: "ix_answers_question_id_index",
                table: "answer",
                columns: new[] { "QuestionId", "Index" });

            migrationBuilder.CreateIndex(
                name: "IX_AspNetRoleClaims_RoleId",
                table: "AspNetRoleClaims",
                column: "RoleId");

            migrationBuilder.CreateIndex(
                name: "RoleNameIndex",
                table: "AspNetRoles",
                column: "NormalizedName",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUserClaims_UserId",
                table: "AspNetUserClaims",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUserLogins_UserId",
                table: "AspNetUserLogins",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUserRoles_RoleId",
                table: "AspNetUserRoles",
                column: "RoleId");

            migrationBuilder.CreateIndex(
                name: "ux_asp_net_users_normalized_email",
                table: "AspNetUsers",
                column: "NormalizedEmail",
                unique: true,
                filter: "\"NormalizedEmail\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ux_asp_net_users_normalized_user_name",
                table: "AspNetUsers",
                column: "NormalizedUserName",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_assignment_classroom_status",
                table: "assignment",
                columns: new[] { "classroom_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_assignment_created_by_id",
                table: "assignment",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "IX_assignment_published_id",
                table: "assignment",
                column: "published_id");

            migrationBuilder.CreateIndex(
                name: "IX_assignment_quiz_id",
                table: "assignment",
                column: "quiz_id");

            migrationBuilder.CreateIndex(
                name: "IX_assignment_target_group_id",
                table: "assignment",
                column: "target_group_id");

            migrationBuilder.CreateIndex(
                name: "ix_assignment_target_student_ids",
                table: "assignment",
                column: "target_student_ids")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.CreateIndex(
                name: "IX_classroom_curriculum_id",
                table: "classroom",
                column: "curriculum_id");

            migrationBuilder.CreateIndex(
                name: "IX_classroom_grade_id",
                table: "classroom",
                column: "grade_id");

            migrationBuilder.CreateIndex(
                name: "IX_classroom_subject_id",
                table: "classroom",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "ix_classrooms_teacher_archived",
                table: "classroom",
                columns: new[] { "teacher_id", "is_archived" });

            migrationBuilder.CreateIndex(
                name: "ux_classrooms_join_code",
                table: "classroom",
                column: "join_code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_classroom_groups_classroom_name",
                table: "classroom_group",
                columns: new[] { "classroom_id", "name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_classroom_group_member_student_id",
                table: "classroom_group_member",
                column: "student_id");

            migrationBuilder.CreateIndex(
                name: "ux_classroom_group_members_group_student",
                table: "classroom_group_member",
                columns: new[] { "classroom_group_id", "student_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_classroom_members_student_status",
                table: "classroom_member",
                columns: new[] { "student_id", "status" });

            migrationBuilder.CreateIndex(
                name: "ux_classroom_members_classroom_student",
                table: "classroom_member",
                columns: new[] { "classroom_id", "student_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_curriculums_display_order",
                table: "curriculum",
                column: "display_order");

            migrationBuilder.CreateIndex(
                name: "ux_curriculums_code",
                table: "curriculum",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_grades_curriculum_id_display_order",
                table: "grade",
                columns: new[] { "curriculum_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "ix_grades_education_stage",
                table: "grade",
                column: "education_stage");

            migrationBuilder.CreateIndex(
                name: "ux_grades_curriculum_id_code",
                table: "grade",
                columns: new[] { "curriculum_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_grades_curriculum_id_slug",
                table: "grade",
                columns: new[] { "curriculum_id", "slug" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_mistake_entry_question_id",
                table: "mistake_entry",
                column: "question_id");

            migrationBuilder.CreateIndex(
                name: "IX_mistake_entry_quiz_id",
                table: "mistake_entry",
                column: "quiz_id");

            migrationBuilder.CreateIndex(
                name: "ix_mistake_entry_student_resolved",
                table: "mistake_entry",
                columns: new[] { "student_id", "is_resolved" });

            migrationBuilder.CreateIndex(
                name: "IX_mistake_entry_topic_id",
                table: "mistake_entry",
                column: "topic_id");

            migrationBuilder.CreateIndex(
                name: "ux_mistake_entry_student_question",
                table: "mistake_entry",
                columns: new[] { "student_id", "question_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_parent_student_links_student_status",
                table: "parent_student_link",
                columns: new[] { "student_id", "status" });

            migrationBuilder.CreateIndex(
                name: "ux_parent_student_links_active_pair",
                table: "parent_student_link",
                columns: new[] { "parent_id", "student_id" },
                unique: true,
                filter: "\"status\" = 'Active'");

            migrationBuilder.CreateIndex(
                name: "ux_parent_student_links_invite_code",
                table: "parent_student_link",
                column: "invite_code",
                unique: true,
                filter: "\"invite_code\" IS NOT NULL AND \"status\" = 'Pending'");

            migrationBuilder.CreateIndex(
                name: "IX_parent_weekly_digest_student_id",
                table: "parent_weekly_digest",
                column: "student_id");

            migrationBuilder.CreateIndex(
                name: "ux_parent_weekly_digest_parent_student_week",
                table: "parent_weekly_digest",
                columns: new[] { "parent_id", "student_id", "week_start_utc" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_questions_quiz_id_index",
                table: "question",
                columns: new[] { "QuizId", "Index" });

            migrationBuilder.CreateIndex(
                name: "ix_questions_topic_id",
                table: "question",
                column: "topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_answers_item_index",
                table: "question_bank_answer",
                columns: new[] { "question_bank_item_id", "index" });

            migrationBuilder.CreateIndex(
                name: "IX_question_bank_item_topic_id",
                table: "question_bank_item",
                column: "topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_items_owner_subject_topic",
                table: "question_bank_item",
                columns: new[] { "owner_id", "subject_id", "topic_id" });

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_items_public_subject_topic",
                table: "question_bank_item",
                columns: new[] { "subject_id", "topic_id", "cognitive_level" },
                filter: "\"is_public\" = true");

            migrationBuilder.CreateIndex(
                name: "ix_question_bank_items_tags",
                table: "question_bank_item",
                column: "tags")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.CreateIndex(
                name: "IX_quiz_curriculum_id",
                table: "quiz",
                column: "curriculum_id");

            migrationBuilder.CreateIndex(
                name: "IX_quiz_grade_id",
                table: "quiz",
                column: "grade_id");

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_original_quiz_id",
                table: "quiz",
                column: "original_quiz_id");

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_owner_status",
                table: "quiz",
                columns: new[] { "OwnerId", "Status" });

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_primary_topic_id",
                table: "quiz",
                column: "primary_topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_published_id",
                table: "quiz",
                column: "published_id");

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_subject_stage",
                table: "quiz",
                columns: new[] { "subject_id", "education_stage" });

            migrationBuilder.CreateIndex(
                name: "ix_quizzes_tags",
                table: "quiz",
                column: "Tags")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.CreateIndex(
                name: "ux_quizzes_slug",
                table: "quiz",
                column: "Slug",
                unique: true,
                filter: "\"Status\" <> 'PublishedCopy'");

            migrationBuilder.CreateIndex(
                name: "ix_quiz_publish_trackings_published_id",
                table: "quiz_publish_tracking",
                column: "published_id");

            migrationBuilder.CreateIndex(
                name: "ix_quiz_publish_trackings_quiz_id_created_at",
                table: "quiz_publish_tracking",
                columns: new[] { "quiz_id", "created_at" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_publish_trackings_requested_by_id",
                table: "quiz_publish_tracking",
                column: "requested_by_id");

            migrationBuilder.CreateIndex(
                name: "ux_quiz_publish_trackings_quiz_id_in_progress",
                table: "quiz_publish_tracking",
                column: "quiz_id",
                unique: true,
                filter: "status = 'InProgress'");

            migrationBuilder.CreateIndex(
                name: "ix_quiz_reviews_author_id",
                table: "quiz_review",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_quiz_reviews_quiz_id_created_at",
                table: "quiz_review",
                columns: new[] { "quiz_id", "created_at" });

            migrationBuilder.CreateIndex(
                name: "ux_quiz_reviews_quiz_id_author_id",
                table: "quiz_review",
                columns: new[] { "quiz_id", "author_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_classroom_id",
                table: "quiz_session",
                column: "classroom_id");

            migrationBuilder.CreateIndex(
                name: "IX_quiz_session_HostId",
                table: "quiz_session",
                column: "HostId");

            migrationBuilder.CreateIndex(
                name: "IX_quiz_session_QuizId",
                table: "quiz_session",
                column: "QuizId");

            migrationBuilder.CreateIndex(
                name: "ix_quiz_sessions_published_id",
                table: "quiz_session",
                column: "PublishedId");

            migrationBuilder.CreateIndex(
                name: "ux_quiz_sessions_join_code",
                table: "quiz_session",
                column: "JoinCode",
                unique: true,
                filter: "\"Status\" IN ('Waiting', 'Active')");

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_answer_id_question_id",
                table: "quiz_session_answer",
                columns: new[] { "AnswerId", "QuestionId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_participant_id_quiz_session_id",
                table: "quiz_session_answer",
                columns: new[] { "ParticipantId", "QuizSessionId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_question_id_quiz_id",
                table: "quiz_session_answer",
                columns: new[] { "QuestionId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ix_quiz_session_answers_quiz_session_id_quiz_id",
                table: "quiz_session_answer",
                columns: new[] { "QuizSessionId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_answers_quiz_session_id_participant_id_question_id",
                table: "quiz_session_answer",
                columns: new[] { "QuizSessionId", "ParticipantId", "QuestionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_quiz_session_participant_UserId",
                table: "quiz_session_participant",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_connection_id",
                table: "quiz_session_participant",
                column: "ConnectionId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_quiz_session_id_guest_id",
                table: "quiz_session_participant",
                columns: new[] { "QuizSessionId", "GuestId" },
                unique: true,
                filter: "\"GuestId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ux_quiz_session_participants_quiz_session_id_user_id",
                table: "quiz_session_participant",
                columns: new[] { "QuizSessionId", "UserId" },
                unique: true,
                filter: "\"UserId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_result_assignment_user",
                table: "result",
                columns: new[] { "assignment_id", "UserId" });

            migrationBuilder.CreateIndex(
                name: "IX_result_UserId",
                table: "result",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "ix_results_published_id",
                table: "result",
                column: "PublishedId");

            migrationBuilder.CreateIndex(
                name: "ix_results_quiz_id_user_id",
                table: "result",
                columns: new[] { "QuizId", "UserId" });

            migrationBuilder.CreateIndex(
                name: "ix_result_answers_answer_id_question_id",
                table: "result_answer",
                columns: new[] { "AnswerId", "QuestionId" });

            migrationBuilder.CreateIndex(
                name: "ix_result_answers_question_id_quiz_id",
                table: "result_answer",
                columns: new[] { "QuestionId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ix_result_answers_result_id_quiz_id",
                table: "result_answer",
                columns: new[] { "ResultId", "QuizId" });

            migrationBuilder.CreateIndex(
                name: "ux_result_answers_result_id_question_id",
                table: "result_answer",
                columns: new[] { "ResultId", "QuestionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_saved_quiz_QuizId",
                table: "saved_quiz",
                column: "QuizId");

            migrationBuilder.CreateIndex(
                name: "ux_saved_quizzes_user_id_quiz_id",
                table: "saved_quiz",
                columns: new[] { "UserId", "QuizId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_student_profile_curriculum_id",
                table: "student_profile",
                column: "curriculum_id");

            migrationBuilder.CreateIndex(
                name: "IX_student_profile_grade_id",
                table: "student_profile",
                column: "grade_id");

            migrationBuilder.CreateIndex(
                name: "ux_student_profiles_user_id",
                table: "student_profile",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_student_topic_mastery_student_subject",
                table: "student_topic_mastery",
                columns: new[] { "student_id", "subject_id" });

            migrationBuilder.CreateIndex(
                name: "IX_student_topic_mastery_subject_id",
                table: "student_topic_mastery",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "IX_student_topic_mastery_topic_id",
                table: "student_topic_mastery",
                column: "topic_id");

            migrationBuilder.CreateIndex(
                name: "ux_student_topic_mastery_student_topic_level",
                table: "student_topic_mastery",
                columns: new[] { "student_id", "topic_id", "cognitive_level" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_subjects_grade_id_display_order",
                table: "subject",
                columns: new[] { "grade_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "ux_subjects_grade_id_slug",
                table: "subject",
                columns: new[] { "grade_id", "slug" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_teacher_profiles_user_id",
                table: "teacher_profile",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_topic_parent_topic_id",
                table: "topic",
                column: "parent_topic_id");

            migrationBuilder.CreateIndex(
                name: "ix_topics_subject_parent_order",
                table: "topic",
                columns: new[] { "subject_id", "parent_topic_id", "display_order" });

            migrationBuilder.CreateIndex(
                name: "ux_topics_custom_owner_subject_slug",
                table: "topic",
                columns: new[] { "owner_id", "subject_id", "slug" },
                unique: true,
                filter: "\"is_official\" = false");

            migrationBuilder.CreateIndex(
                name: "ux_topics_official_subject_slug",
                table: "topic",
                columns: new[] { "subject_id", "slug" },
                unique: true,
                filter: "\"is_official\" = true");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AspNetRoleClaims");

            migrationBuilder.DropTable(
                name: "AspNetUserClaims");

            migrationBuilder.DropTable(
                name: "AspNetUserLogins");

            migrationBuilder.DropTable(
                name: "AspNetUserRoles");

            migrationBuilder.DropTable(
                name: "AspNetUserTokens");

            migrationBuilder.DropTable(
                name: "classroom_group_member");

            migrationBuilder.DropTable(
                name: "classroom_member");

            migrationBuilder.DropTable(
                name: "mistake_entry");

            migrationBuilder.DropTable(
                name: "parent_student_link");

            migrationBuilder.DropTable(
                name: "parent_weekly_digest");

            migrationBuilder.DropTable(
                name: "question_bank_answer");

            migrationBuilder.DropTable(
                name: "quiz_publish_tracking");

            migrationBuilder.DropTable(
                name: "quiz_review");

            migrationBuilder.DropTable(
                name: "quiz_session_answer");

            migrationBuilder.DropTable(
                name: "result_answer");

            migrationBuilder.DropTable(
                name: "saved_quiz");

            migrationBuilder.DropTable(
                name: "student_profile");

            migrationBuilder.DropTable(
                name: "student_topic_mastery");

            migrationBuilder.DropTable(
                name: "teacher_profile");

            migrationBuilder.DropTable(
                name: "AspNetRoles");

            migrationBuilder.DropTable(
                name: "question_bank_item");

            migrationBuilder.DropTable(
                name: "quiz_session_participant");

            migrationBuilder.DropTable(
                name: "answer");

            migrationBuilder.DropTable(
                name: "result");

            migrationBuilder.DropTable(
                name: "quiz_session");

            migrationBuilder.DropTable(
                name: "question");

            migrationBuilder.DropTable(
                name: "assignment");

            migrationBuilder.DropTable(
                name: "classroom_group");

            migrationBuilder.DropTable(
                name: "quiz");

            migrationBuilder.DropTable(
                name: "classroom");

            migrationBuilder.DropTable(
                name: "topic");

            migrationBuilder.DropTable(
                name: "AspNetUsers");

            migrationBuilder.DropTable(
                name: "subject");

            migrationBuilder.DropTable(
                name: "grade");

            migrationBuilder.DropTable(
                name: "curriculum");
        }
    }
}
