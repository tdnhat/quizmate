using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.AiChat;

public sealed class AiMessageConfiguration : IEntityTypeConfiguration<AiMessage>
{
    public void Configure(EntityTypeBuilder<AiMessage> entity)
    {
        entity.ToTable("ai_message", table =>
        {
            table.HasCheckConstraint(
                "ck_ai_message_role",
                EnumCheckConstraint.In<AiMessageRole>("role"));
            table.HasCheckConstraint(
                "ck_ai_message_proposal_status",
                EnumCheckConstraint.In<AiProposalStatus>("proposal_status"));
        });

        entity.HasKey(message => message.Id)
            .HasName("pk_ai_message");

        entity.Property(message => message.Id)
            .HasColumnName("id")
            .UseIdentityByDefaultColumn();

        entity.Property(message => message.ConversationId)
            .HasColumnName("conversation_id");

        entity.Property(message => message.Role)
            .HasColumnName("role")
            .HasConversion<string>()
            .HasMaxLength(16);

        entity.Property(message => message.Content)
            .HasColumnName("content")
            .HasMaxLength(AiMessage.ContentMaxLength);

        entity.Property(message => message.ProposalJson)
            .HasColumnName("proposal_json")
            .HasColumnType("jsonb");

        entity.Property(message => message.ProposalStatus)
            .HasColumnName("proposal_status")
            .HasConversion<string>()
            .HasMaxLength(16);

        entity.Property(message => message.InputTokens)
            .HasColumnName("input_tokens");

        entity.Property(message => message.OutputTokens)
            .HasColumnName("output_tokens");

        entity.Property(message => message.CreatedAt)
            .HasColumnName("created_at");

        entity.HasOne(message => message.Conversation)
            .WithMany(conversation => conversation.Messages)
            .HasForeignKey(message => message.ConversationId)
            .HasConstraintName("fk_ai_message_ai_conversation_conversation_id")
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasIndex(message => new { message.ConversationId, message.CreatedAt })
            .HasDatabaseName("ix_ai_message_conversation_id_created_at");
    }
}
