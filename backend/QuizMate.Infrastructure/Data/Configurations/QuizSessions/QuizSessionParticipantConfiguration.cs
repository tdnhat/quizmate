using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.QuizSessions
{
    public sealed class QuizSessionParticipantConfiguration : IEntityTypeConfiguration<QuizSessionParticipant>
    {
        public void Configure(EntityTypeBuilder<QuizSessionParticipant> entity)
        {
            entity.HasOne(p => p.User)
                .WithMany()
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasIndex(p => p.ConnectionId)
                .IsUnique();
        }
    }
}
