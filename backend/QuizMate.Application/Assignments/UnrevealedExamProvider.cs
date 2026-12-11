using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Assignments
{
    internal sealed class UnrevealedExamProvider : IUnrevealedExamProvider
    {
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly TimeProvider _timeProvider;

        public UnrevealedExamProvider(IAssignmentRepository assignmentRepo
            , TimeProvider timeProvider)
        {
            _assignmentRepo = assignmentRepo;
            _timeProvider = timeProvider;
        }

        public async Task<List<int>> GetQuizIdsAsync(int studentId, CancellationToken cancellationToken)
        {
            // SQL narrows to the student's exams; the reveal rule stays in Assignment.AreAnswersRevealed.
            var exams = await _assignmentRepo.GetExamsForStudentQuery(studentId)
                .AsNoTracking()
                .ToListAsync(cancellationToken);

            var now = _timeProvider.GetUtcNow().UtcDateTime;
            return exams
                .Where(assignment => !assignment.AreAnswersRevealed(now))
                .Select(assignment => assignment.QuizId)
                .Distinct()
                .ToList();
        }
    }
}
