using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.AiChat;

public sealed class AiConversationConfiguration : IEntityTypeConfiguration<AiConversation>
{
    public void Configure(EntityTypeBuilder<AiConversation> entity)
    {
        entity.ToTable("ai_conversation", table =>
        {
            table.HasCheckConstraint(
                "ck_ai_conversation_mode",
                EnumCheckConstraint.In<AiConversationMode>("mode"));
        });

        entity.HasKey(conversation => conversation.Id)
            .HasName("pk_ai_conversation");

        entity.Property(conversation => conversation.Id)
            .HasColumnName("id")
            .UseIdentityByDefaultColumn();

        entity.Property(conversation => conversation.UserId)
            .HasColumnName("user_id");

        entity.Property(conversation => conversation.Mode)
            .HasColumnName("mode")
            .HasConversion<string>()
            .HasMaxLength(32);

        entity.Property(conversation => conversation.Title)
            .HasColumnName("title")
            .HasMaxLength(AiConversation.TitleMaxLength);

        entity.Property(conversation => conversation.QuizId)
            .HasColumnName("quiz_id");

        entity.Property(conversation => conversation.TopicId)
            .HasColumnName("topic_id");

        entity.Property(conversation => conversation.ResultId)
            .HasColumnName("result_id");

        entity.Property(conversation => conversation.MistakeEntryId)
            .HasColumnName("mistake_entry_id");

        entity.Property(conversation => conversation.IsArchived)
            .HasColumnName("is_archived");

        entity.Property(conversation => conversation.CreatedAt)
            .HasColumnName("created_at");

        entity.Property(conversation => conversation.UpdatedAt)
            .HasColumnName("updated_at");

        entity.HasOne(conversation => conversation.User)
            .WithMany()
            .HasForeignKey(conversation => conversation.UserId)
            .HasConstraintName("fk_ai_conversation_users_user_id")
            .OnDelete(DeleteBehavior.Restrict);

        entity.HasOne(conversation => conversation.Quiz)
            .WithMany()
            .HasForeignKey(conversation => conversation.QuizId)
            .HasConstraintName("fk_ai_conversation_quizzes_quiz_id")
            .OnDelete(DeleteBehavior.SetNull);

        entity.HasOne(conversation => conversation.Topic)
            .WithMany()
            .HasForeignKey(conversation => conversation.TopicId)
            .HasConstraintName("fk_ai_conversation_topics_topic_id")
            .OnDelete(DeleteBehavior.SetNull);

        entity.HasOne(conversation => conversation.Result)
            .WithMany()
            .HasForeignKey(conversation => conversation.ResultId)
            .HasConstraintName("fk_ai_conversation_results_result_id")
            .OnDelete(DeleteBehavior.SetNull);

        entity.HasOne(conversation => conversation.MistakeEntry)
            .WithMany()
            .HasForeignKey(conversation => conversation.MistakeEntryId)
            .HasConstraintName("fk_ai_conversation_mistake_entries_mistake_entry_id")
            .OnDelete(DeleteBehavior.SetNull);

        entity.HasIndex(conversation => new { conversation.UserId, conversation.IsArchived, conversation.UpdatedAt })
            .HasDatabaseName("ix_ai_conversation_user_id_is_archived_updated_at");

        entity.HasIndex(conversation => new { conversation.UserId, conversation.QuizId })
            .HasDatabaseName("ix_ai_conversation_user_id_quiz_id");
    }
}
