using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account
{
    internal static class StudentCurriculum
    {
        public static async Task ValidateFavoritesAsync(ISubjectRepository subjects, int? gradeId,
            int[]? favoriteSubjectIds, CancellationToken cancellationToken)
        {
            if (favoriteSubjectIds is not { Length: > 0 })
            {
                return;
            }

            var ids = favoriteSubjectIds.Distinct().ToArray();
            if (!gradeId.HasValue || await subjects.GetActiveByGradeQuery(gradeId.Value)
                .CountAsync(subject => ids.Contains(subject.Id), cancellationToken) != ids.Length)
            {
                throw new BadRequestException("Choose active subjects from the selected grade.");
            }
        }

        public static async Task<int> ResolveAsync(ICurriculumRepository curricula, IGradeRepository grades,
            int? curriculumId, int? gradeId, CancellationToken cancellationToken)
        {
            if (gradeId.HasValue)
            {
                var grade = await grades.FindByIdAsync(gradeId.Value, cancellationToken)
                    ?? throw new NotFoundException("Grade not found.");
                if (curriculumId.HasValue && grade.CurriculumId != curriculumId)
                {
                    throw new BadRequestException("Grade does not belong to this curriculum.");
                }

                return grade.CurriculumId;
            }

            if (curriculumId.HasValue)
            {
                return await curricula.ExistsAsync(curriculumId.Value, cancellationToken)
                    ? curriculumId.Value
                    : throw new NotFoundException("Curriculum not found.");
            }

            return await curricula.GetActiveQuery()
                .Where(item => item.Code == CurriculumDefaults.Code)
                .Select(item => (int?)item.Id)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Default curriculum not found.");
        }
    }
}
