using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Assignments
{
    /// <summary>The one path that creates assignments, for teachers and for remedial practice.</summary>
    internal interface IAssignmentCreator : IFeatureService
    {
        /// <summary>Checks that the caller manages the classroom and that it still takes new assignments.</summary>
        Task EnsureCanAssignAsync(int classroomId, CancellationToken cancellationToken);

        Task ValidateTargetsAsync(int classroomId
            , AssignmentTargetType targetType
            , int? targetGroupId
            , IReadOnlyCollection<int> targetStudentIds
            , CancellationToken cancellationToken);

        /// <summary>Validates the targets and adds the assignment for a published quiz; the caller saves.</summary>
        Task<Assignment> AddAsync(int classroomId
            , int publishedId
            , int ownerId
            , CreateAssignmentRequest request
            , CancellationToken cancellationToken);
    }
}
