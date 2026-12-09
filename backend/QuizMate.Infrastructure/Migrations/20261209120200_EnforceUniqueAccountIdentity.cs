using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class EnforceUniqueAccountIdentity : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "EmailIndex", table: "AspNetUsers");
            migrationBuilder.CreateIndex(
                name: "ux_asp_net_users_normalized_email",
                table: "AspNetUsers",
                column: "NormalizedEmail",
                unique: true);
            migrationBuilder.RenameIndex(
                name: "UserNameIndex",
                table: "AspNetUsers",
                newName: "ux_asp_net_users_normalized_user_name");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameIndex(
                name: "ux_asp_net_users_normalized_user_name",
                table: "AspNetUsers",
                newName: "UserNameIndex");
            migrationBuilder.DropIndex(name: "ux_asp_net_users_normalized_email", table: "AspNetUsers");
            migrationBuilder.CreateIndex(name: "EmailIndex", table: "AspNetUsers", column: "NormalizedEmail");
        }
    }
}
