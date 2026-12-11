using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Identity
{
    public sealed class EmailActionTokenConfiguration : IEntityTypeConfiguration<EmailActionToken>
    {
        public void Configure(EntityTypeBuilder<EmailActionToken> entity)
        {
            entity.ToTable("email_action_tokens", table =>
            {
                table.HasCheckConstraint(
                    "ck_email_action_tokens_action_type",
                    EnumCheckConstraint.In<EmailActionType>("action_type"));
            });

            entity.HasKey(token => token.Id)
                .HasName("pk_email_action_tokens");

            entity.Property(token => token.Id)
                .HasColumnName("id");

            entity.Property(token => token.UserId)
                .HasColumnName("user_id")
                .IsRequired();

            entity.Property(token => token.ActionType)
                .HasColumnName("action_type")
                .HasConversion<string>()
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(token => token.TargetEmail)
                .HasColumnName("target_email")
                .HasMaxLength(EmailActionToken.TargetEmailMaxLength)
                .IsRequired();

            entity.Property(token => token.TokenHash)
                .HasColumnName("token_hash")
                .HasMaxLength(EmailActionToken.TokenHashMaxLength)
                .IsRequired();

            entity.Property(token => token.ExpiresAt)
                .HasColumnName("expires_at")
                .IsRequired();

            entity.Property(token => token.CompletedAt)
                .HasColumnName("completed_at");

            entity.Property(token => token.RevokedAt)
                .HasColumnName("revoked_at");

            entity.Property(token => token.CreatedAt)
                .HasColumnName("created_at")
                .IsRequired();

            entity.HasOne(token => token.User)
                .WithMany()
                .HasForeignKey(token => token.UserId)
                .HasConstraintName("fk_email_action_tokens_users_user_id")
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(token => token.TokenHash)
                .IsUnique()
                .HasDatabaseName("ux_email_action_tokens_token_hash");

            entity.HasIndex(token => new { token.UserId, token.ActionType })
                .HasDatabaseName("ix_email_action_tokens_user_id_action_type");
        }
    }
}
