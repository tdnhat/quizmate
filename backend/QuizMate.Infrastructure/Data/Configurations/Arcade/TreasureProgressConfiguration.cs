using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Arcade.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Arcade;

public sealed class TreasureProgressConfiguration : IEntityTypeConfiguration<TreasureProgress>
{
    public void Configure(EntityTypeBuilder<TreasureProgress> entity)
    {
        entity.ToTable("arcade_treasure_progress");
        entity.HasKey(x => x.StudentId).HasName("pk_arcade_treasure_progress");
        entity.Property(x => x.StudentId).HasColumnName("student_id").ValueGeneratedNever();
        entity.Property(x => x.Version).HasColumnName("version").IsConcurrencyToken();
        entity.Property(x => x.State).HasColumnName("state").HasColumnType("jsonb")
            .HasConversion(value => JsonSerializer.Serialize(value, JsonSerializerOptions.Default),
                json => JsonSerializer.Deserialize<TreasureState>(json, JsonSerializerOptions.Default)!);
        entity.HasOne<AppUser>().WithMany().HasForeignKey(x => x.StudentId)
            .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_arcade_treasure_progress_student");
    }
}
