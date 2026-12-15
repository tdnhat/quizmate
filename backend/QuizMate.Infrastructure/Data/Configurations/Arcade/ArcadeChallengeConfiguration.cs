using System.Text.Json;

using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade
{
    public sealed class ArcadeChallengeConfiguration : IEntityTypeConfiguration<ArcadeChallenge>
    {
        public void Configure(EntityTypeBuilder<ArcadeChallenge> entity)
        {
            entity.ToTable("arcade_challenge", table =>
            {
                table.HasCheckConstraint("ck_arcade_challenge_game", EnumCheckConstraint.In<ArcadeGame>("game"));
                table.HasCheckConstraint("ck_arcade_challenge_revision", "\"revision\" > 0");
            });

            entity.HasKey(challenge => challenge.Id).HasName("pk_arcade_challenge");

            entity.Property(challenge => challenge.Id).HasColumnName("id");
            entity.Property(challenge => challenge.TopicId).HasColumnName("topic_id");
            entity.Property(challenge => challenge.Code).HasColumnName("code");
            entity.Property(challenge => challenge.Revision).HasColumnName("revision");
            entity.Property(challenge => challenge.Game).HasColumnName("game").HasConversion<string>();
            entity.Property(challenge => challenge.IsApproved).HasColumnName("is_approved");
            entity.Property(challenge => challenge.Content).HasColumnName("content")
                .HasColumnType("jsonb").HasConversion(
                    value => JsonSerializer.Serialize(value, JsonSerializerOptions.Default),
                    json => JsonSerializer.Deserialize<ArcadeContent>(json, JsonSerializerOptions.Default)!);

            entity.HasOne<Topic>().WithMany()
                .HasForeignKey(challenge => challenge.TopicId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_arcade_challenge_topic_topic_id");

            entity.HasIndex(challenge => new { challenge.TopicId, challenge.Code, challenge.Revision }).IsUnique()
                .HasDatabaseName("ux_arcade_challenge_topic_id_code_revision");
        }
    }
}
