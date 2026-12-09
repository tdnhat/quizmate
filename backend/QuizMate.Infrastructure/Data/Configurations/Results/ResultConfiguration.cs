using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Infrastructure.Data.Configurations.Results
{
    public sealed class ResultConfiguration : IEntityTypeConfiguration<Result>
    {
        public void Configure(EntityTypeBuilder<Result> entity)
        {
            // Result answers reference (Id, QuizId) to keep their questions inside the result's quiz.
            entity.HasAlternateKey(r => new { r.Id, r.QuizId })
                .HasName("ak_results_id_quiz_id");
        }
    }
}
