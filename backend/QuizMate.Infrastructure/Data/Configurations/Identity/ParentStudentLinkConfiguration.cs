using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class ParentStudentLinkConfiguration : IEntityTypeConfiguration<ParentStudentLink>
    {
        public void Configure(EntityTypeBuilder<ParentStudentLink> entity)
        {
            entity.ToTable("parent_student_links", table =>
            {
                table.HasCheckConstraint(
                    "ck_parent_student_links_type",
                    EnumCheckConstraint.In<ParentStudentLinkType>("link_type"));
                table.HasCheckConstraint(
                    "ck_parent_student_links_status",
                    EnumCheckConstraint.In<ParentStudentLinkStatus>("status"));
                table.HasCheckConstraint(
                    "ck_parent_student_links_not_self",
                    "\"student_id\" IS NULL OR \"parent_id\" <> \"student_id\"");
            });

            entity.HasKey(link => link.Id)
                .HasName("pk_parent_student_links");

            entity.Property(link => link.Id)
                .HasColumnName("id");

            entity.Property(link => link.ParentId)
                .HasColumnName("parent_id");

            entity.Property(link => link.StudentId)
                .HasColumnName("student_id");

            entity.Property(link => link.LinkType)
                .HasColumnName("link_type")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(link => link.Status)
                .HasColumnName("status")
                .HasConversion<string>()
                .HasMaxLength(32)
                .IsRequired();

            entity.Property(link => link.InviteCode)
                .HasColumnName("invite_code")
                .HasMaxLength(ParentStudentLink.InviteCodeMaxLength);

            entity.Property(link => link.InviteExpiresAt)
                .HasColumnName("invite_expires_at");

            entity.Property(link => link.LinkedAt)
                .HasColumnName("linked_at");

            entity.Property(link => link.CreatedAt)
                .HasColumnName("created_at");

            entity.Property(link => link.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasOne(link => link.Parent)
                .WithMany()
                .HasForeignKey(link => link.ParentId)
                .HasConstraintName("fk_parent_student_links_asp_net_users_parent_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(link => link.Student)
                .WithMany()
                .HasForeignKey(link => link.StudentId)
                .HasConstraintName("fk_parent_student_links_asp_net_users_student_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(link => link.InviteCode)
                .IsUnique()
                .HasFilter("\"invite_code\" IS NOT NULL AND \"status\" = 'Pending'")
                .HasDatabaseName("ux_parent_student_links_invite_code");

            entity.HasIndex(link => new { link.ParentId, link.StudentId })
                .IsUnique()
                .HasFilter("\"status\" = 'Active'")
                .HasDatabaseName("ux_parent_student_links_active_pair");

            entity.HasIndex(link => new { link.StudentId, link.Status })
                .HasDatabaseName("ix_parent_student_links_student_status");
        }
    }
}
