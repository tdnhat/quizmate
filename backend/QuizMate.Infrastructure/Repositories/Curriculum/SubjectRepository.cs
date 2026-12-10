using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Curriculum
{
    public sealed class SubjectRepository
        : Repository<Subject>, ISubjectRepository
    {
        public SubjectRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Subject?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(subject => subject.Id == id, cancellationToken);

        public Task<bool> SlugExistsAsync(int gradeId, string slug, int? exceptSubjectId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(subject => subject.GradeId == gradeId
                && subject.Slug == slug
                && subject.Id != exceptSubjectId, cancellationToken);
    }
}
