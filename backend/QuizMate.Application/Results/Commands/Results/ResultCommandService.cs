using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Grading;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Results.Commands.Results
{
    /// <summary>Grading solo and assignment attempts. A quiz the caller cannot read is not found.</summary>
    internal sealed class ResultCommandService : IResultCommandService
    {
        private readonly IResultRepository resultRepo;
        private readonly IQuizRepository quizRepo;
        private readonly IAssignmentRepository assignmentRepo;
        private readonly IClassroomMemberRepository classroomMemberRepo;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnrevealedExamProvider _unrevealedExamProvider;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultCommandService(IResultRepository resultRepo
            , IQuizRepository quizRepo
            , IAssignmentRepository assignmentRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IQuizPermissionChecker quizPermissions
            , IUnrevealedExamProvider unrevealedExamProvider
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepo = resultRepo;
            _quizRepo = quizRepo;
            _assignmentRepo = assignmentRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _quizPermissions = quizPermissions;
            _unrevealedExamProvider = unrevealedExamProvider;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public async Task<int> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var source = request.Source;
            int? pinnedPublishedId = null;

            if (request.AssignmentId.HasValue)
            {
                var assignment = await _assignmentRepo.GetWithTargetsAsync(request.AssignmentId.Value, cancellationToken)
                    ?? throw new NotFoundException("Assignment not found.");

                if (assignment.QuizId != request.QuizId)
                {
                    throw new BadRequestException("The submitted quiz does not match this assignment.");
                }

                assignment.EnsureSubmittable(now);

                var isMember = await _classroomMemberRepo.IsActiveMemberAsync(assignment.ClassroomId, userId, cancellationToken);
                if (!isMember || !IsStudentTargeted(assignment, userId))
                {
                    throw new ForbiddenException("You are not assigned to this assignment.");
                }

                if (assignment.MaxAttempts.HasValue)
                {
                    var attempts = await _resultRepo.GetQuery(candidate =>
                            candidate.AssignmentId == assignment.Id && candidate.UserId == userId)
                        .CountAsync(cancellationToken);
                    if (attempts >= assignment.MaxAttempts.Value)
                    {
                        throw new ConflictException("You have reached the maximum number of attempts for this assignment.");
                    }
                }

                pinnedPublishedId = assignment.PublishedId;
                source = ResultSource.Assignment;
            }

            var publishedId = pinnedPublishedId;
            if (!publishedId.HasValue)
            {
                var quiz = await _quizPermissions.GetReadableQuery()
                        .Where(candidate => candidate.Id == request.QuizId)
                        .Select(candidate => new { candidate.Id, candidate.PublishedId })
                        .FirstOrDefaultAsync(cancellationToken)
                    ?? throw new NotFoundException("Quiz not found.");

                // A solo attempt would grade the exam's questions before the exam reveals its answers.
                var unrevealedExamQuizIds = await _unrevealedExamProvider.GetQuizIdsAsync(userId, cancellationToken);
                if (unrevealedExamQuizIds.Contains(quiz.Id))
                {
                    throw new ConflictException("This quiz is assigned to you as an exam. Take it from the assignment until the exam's answers are released.");
                }

                // An attempt started before a republish is graded against the copy it was taken from.
                publishedId = request.PublishedId ?? quiz.PublishedId
                    ?? throw new BadRequestException("Only published quizzes can be submitted.");
            }

            var publication = await _quizRepo.FindPublishedCopyAsync(request.QuizId, publishedId.Value, cancellationToken)
                ?? throw new BadRequestException("The quiz version was not found.");

            var answers = (request.ResultAnswers ?? [])
                .Select(answer => new SubmittedAnswerInput(
                    answer.QuestionId,
                    answer.AnswerId,
                    answer.SelectedAnswerIds,
                    answer.TextAnswer,
                    answer.MatchingPairs?
                        .Select(pair => new MatchingPairInput(pair.AnswerId, pair.MatchedText))
                        .ToList(),
                    answer.OrderedAnswerIds));

            var result = Result.Submit(request.QuizId
                , publication
                , userId
                , request.TimeTaken
                , answers
                , now
                , source
                , request.AssignmentId);

            _resultRepo.Add(result);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return result.Id;
        }

        private static bool IsStudentTargeted(Assignment assignment, int studentId) =>
            assignment.TargetType switch
            {
                AssignmentTargetType.Group => assignment.TargetGroup?.GroupMembers.Any(member => member.StudentId == studentId) ?? false,
                AssignmentTargetType.SelectedStudents => assignment.TargetStudentIds.Contains(studentId),
                _ => true,
            };
    }
}
