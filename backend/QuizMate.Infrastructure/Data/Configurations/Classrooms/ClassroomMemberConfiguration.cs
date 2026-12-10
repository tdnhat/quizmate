using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Classrooms
{
    public sealed class ClassroomMemberConfiguration : IEntityTypeConfiguration<ClassroomMember>
    {
        public void Configure(EntityTypeBuilder<ClassroomMember> entity)
        {
            entity.ToTable("classroom_members", table => table.HasCheckConstraint(
                "ck_classroom_members_status",
                EnumCheckConstraint.In<ClassroomMemberStatus>("status")));

            entity.HasKey(member => member.Id)
                .HasName("pk_classroom_members");

            entity.Property(member => member.Id).HasColumnName("id");
            entity.Property(member => member.ClassroomId).HasColumnName("classroom_id");
            entity.Property(member => member.StudentId).HasColumnName("student_id");

            entity.Property(member => member.Status)
                .HasColumnName("status")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(member => member.JoinedAt).HasColumnName("joined_at");
            entity.Property(member => member.RemovedAt).HasColumnName("removed_at");
            entity.Property(member => member.CreatedAt).HasColumnName("created_at");
            entity.Property(member => member.UpdatedAt).HasColumnName("updated_at");

            entity.HasOne(member => member.Student)
                .WithMany()
                .HasForeignKey(member => member.StudentId)
                .HasConstraintName("fk_classroom_members_asp_net_users_student_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(member => new { member.ClassroomId, member.StudentId })
                .IsUnique()
                .HasDatabaseName("ux_classroom_members_classroom_student");

            entity.HasIndex(member => new { member.StudentId, member.Status })
                .HasDatabaseName("ix_classroom_members_student_status");
        }
    }
}
