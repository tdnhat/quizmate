using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Assignments
{
    internal sealed class UnrevealedExamProvider : IUnrevealedExamProvider
    {
        private readonly IAssignmentRepository assignmentRepo;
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
            var exams = await _assignmentRepo.GetQuery(assignment => assignment.Mode == AssignmentMode.Exam
                    && assignment.Classroom.Members.Any(member => member.StudentId == studentId
                        && member.Status == ClassroomMemberStatus.Active)
                    && (assignment.TargetType == AssignmentTargetType.WholeClass
                        || (assignment.TargetType == AssignmentTargetType.SelectedStudents
                            && assignment.TargetStudentIds.Contains(studentId))
                        || (assignment.TargetType == AssignmentTargetType.Group
                            && assignment.TargetGroup != null
                            && assignment.TargetGroup.GroupMembers.Any(member => member.StudentId == studentId))))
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
