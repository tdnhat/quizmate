using Microsoft.EntityFrameworkCore.Migrations;

namespace QuizMate.Infrastructure.Migrations;

public partial class AddTreasureProgress : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.Sql("""
            CREATE TABLE arcade_treasure_progress (
                student_id integer CONSTRAINT pk_arcade_treasure_progress PRIMARY KEY,
                version integer NOT NULL,
                state jsonb NOT NULL,
                CONSTRAINT fk_arcade_treasure_progress_student FOREIGN KEY (student_id)
                    REFERENCES "AspNetUsers" ("Id") ON DELETE CASCADE
            );
            """);

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropTable("arcade_treasure_progress");
}
