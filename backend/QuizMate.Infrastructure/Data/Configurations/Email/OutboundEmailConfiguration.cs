using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Email.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Email
{
    public sealed class OutboundEmailConfiguration : IEntityTypeConfiguration<OutboundEmail>
    {
        public void Configure(EntityTypeBuilder<OutboundEmail> entity)
        {
            entity.ToTable("outbound_emails", table =>
            {
                table.HasCheckConstraint(
                    "ck_outbound_emails_status",
                    EnumCheckConstraint.In<OutboundEmailStatus>("status"));
            });

            entity.HasKey(email => email.Id)
                .HasName("pk_outbound_emails");

            entity.Property(email => email.Id)
                .HasColumnName("id");

            entity.Property(email => email.UserId)
                .HasColumnName("user_id");

            entity.Property(email => email.Recipient)
                .HasColumnName("recipient")
                .HasMaxLength(OutboundEmail.RecipientMaxLength)
                .IsRequired();

            entity.Property(email => email.Subject)
                .HasColumnName("subject")
                .HasMaxLength(OutboundEmail.SubjectMaxLength)
                .IsRequired();

            entity.Property(email => email.TemplateKey)
                .HasColumnName("template_key")
                .HasMaxLength(OutboundEmail.TemplateKeyMaxLength)
                .IsRequired();

            entity.Property(email => email.Provider)
                .HasColumnName("provider")
                .HasMaxLength(OutboundEmail.ProviderMaxLength)
                .IsRequired();

            entity.Property(email => email.ProviderMessageId)
                .HasColumnName("provider_message_id")
                .HasMaxLength(OutboundEmail.ProviderMessageIdMaxLength);

            entity.Property(email => email.Status)
                .HasColumnName("status")
                .HasConversion<string>()
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(email => email.ErrorMessage)
                .HasColumnName("error_message")
                .HasMaxLength(OutboundEmail.ErrorMessageMaxLength);

            entity.Property(email => email.SentAt)
                .HasColumnName("sent_at");

            entity.Property(email => email.CreatedAt)
                .HasColumnName("created_at")
                .IsRequired();

            entity.HasOne(email => email.User)
                .WithMany()
                .HasForeignKey(email => email.UserId)
                .HasConstraintName("fk_outbound_emails_users_user_id")
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(email => email.Recipient)
                .HasDatabaseName("ix_outbound_emails_recipient");

            entity.HasIndex(email => email.CreatedAt)
                .HasDatabaseName("ix_outbound_emails_created_at");

            // Delivery jobs and the digest scheduler look up attempts by their delivery key.
            entity.HasIndex(email => email.TemplateKey)
                .HasDatabaseName("ix_outbound_emails_template_key");
        }
    }
}
