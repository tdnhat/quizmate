using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultSubmissionKeyConfiguration : IEntityTypeConfiguration<ResultSubmissionKey>
    {
        public const string UniqueUserClientIndex = "ux_result_submission_key_user_client";

        public void Configure(EntityTypeBuilder<ResultSubmissionKey> entity)
        {
            entity.ToTable("result_submission_key", table =>
            {
                table.HasCheckConstraint(
                    "ck_result_submission_key_status",
                    EnumCheckConstraint.In<SubmissionKeyStatus>("status"));
                table.HasCheckConstraint(
                    "ck_result_submission_key_committed",
                    "(status = 'Committed' AND submission_fingerprint IS NOT NULL) " +
                    "OR (status = 'Aborted' AND result_id IS NULL)");
            });

            entity.HasKey(key => key.Id)
                .HasName("pk_result_submission_key");

            entity.Property(key => key.Id)
                .HasColumnName("id");

            entity.Property(key => key.UserId)
                .HasColumnName("user_id")
                .IsRequired();

            entity.Property(key => key.ClientSubmissionId)
                .HasColumnName("client_submission_id")
                .IsRequired();

            entity.Property(key => key.Status)
                .HasColumnName("status")
                .HasConversion<string>()
                .HasMaxLength(16)
                .IsRequired();

            entity.Property(key => key.SubmissionFingerprint)
                .HasColumnName("submission_fingerprint")
                .HasMaxLength(64);

            entity.Property(key => key.ResultId)
                .HasColumnName("result_id");

            entity.Property(key => key.CreatedAt)
                .HasColumnName("created_at")
                .IsRequired();

            entity.HasIndex(key => new { key.UserId, key.ClientSubmissionId })
                .IsUnique()
                .HasDatabaseName(UniqueUserClientIndex);

            entity.HasIndex(key => key.ResultId)
                .HasDatabaseName("ix_result_submission_key_result_id");

            entity.HasOne(key => key.User)
                .WithMany()
                .HasForeignKey(key => key.UserId)
                .HasConstraintName("fk_result_submission_key_user_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(key => key.Result)
                .WithMany()
                .HasForeignKey(key => key.ResultId)
                .HasConstraintName("fk_result_submission_key_result_id")
                .OnDelete(DeleteBehavior.SetNull);
        }
    }
}
