using QuizMate.Application.Abstractions;
using QuizMate.Application.Analytics.Commands.GeneratedQuizzes;
using QuizMate.Application.Assignments;
using QuizMate.Application.Assignments.Realtime;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Repositories;

namespace QuizMate.Application.Analytics.Commands.RemedialAssignments
{
    internal sealed class RemedialAssignmentCommandService : IRemedialAssignmentCommandService
    {
        private readonly IStudentTopicMasteryRepository _studentTopicMasteryRepo;
        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IGeneratedQuizBuilder _generatedQuizBuilder;
        private readonly IAssignmentCreator _assignmentCreator;
        private readonly IAssignmentRealtimePusher _assignmentRealtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public RemedialAssignmentCommandService(IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IQuestionBankRepository questionBankRepo
            , ITopicRepository topicRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IGeneratedQuizBuilder generatedQuizBuilder
            , IAssignmentCreator assignmentCreator
            , IAssignmentRealtimePusher assignmentRealtimePusher
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _questionBankRepo = questionBankRepo;
            _topicRepo = topicRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _generatedQuizBuilder = generatedQuizBuilder;
            _assignmentCreator = assignmentCreator;
            _assignmentRealtimePusher = assignmentRealtimePusher;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<RemedialAssignmentResponse> CreateAsync(int classroomId
            , CreateRemedialAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var teacherId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;

            var response = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                await _assignmentCreator.EnsureCanAssignAsync(classroomId, token);

                var topic = await _topicRepo.FindByIdAsync(request.TopicId, token)
                    ?? throw new NotFoundException("Topic not found.");
                if (!topic.IsActive)
                {
                    throw new BadRequestException("Selected topic is inactive.");
                }

                if (!topic.IsOfficial && !isAdmin && topic.OwnerId != teacherId)
                {
                    throw new ForbiddenException("You cannot use another teacher's custom topic.");
                }

                var subject = await _generatedQuizBuilder.GetActiveSubjectAsync(topic.SubjectId, token);
                var activeStudentIds = await _classroomMemberRepo.GetActiveStudentIdsAsync(classroomId, token);
                var threshold = request.MasteryThreshold;
                var weakStudentIds = await _studentTopicMasteryRepo.GetWeakStudentIdsAsync(topic.Id
                    , activeStudentIds
                    , threshold
                    , token);
                if (weakStudentIds.Count == 0)
                {
                    throw new BadRequestException("No active student in this classroom is below the mastery threshold for this topic.");
                }

                var candidateIds = await _questionBankRepo.GetAccessibleIdsByTopicAsync(topic.Id
                    , teacherId
                    , isAdmin
                    , token);
                if (candidateIds.Count == 0)
                {
                    throw new BadRequestException("The question bank has no questions for this topic.");
                }

                GeneratedQuizBuilder.Shuffle(candidateIds);
                var drafts = await _generatedQuizBuilder.LoadBankDraftsAsync(candidateIds.Take(request.QuestionCount).ToList(), token);

                var title = string.IsNullOrWhiteSpace(request.Title)
                    ? $"Remedial practice: {topic.Name}"
                    : request.Title.Trim();
                if (title.Length > Assignment.TitleMaxLength)
                {
                    title = title[..Assignment.TitleMaxLength];
                }

                var (quiz, publication) = await _generatedQuizBuilder.CreatePublishedAsync(teacherId
                    , title
                    , $"Remedial practice for {topic.Name}."
                    , subject
                    , topic.Id
                    , drafts
                    , token);

                var assignment = await _assignmentCreator.AddAsync(classroomId
                    , publication.Id
                    , teacherId
                    , new CreateAssignmentRequest
                    {
                        QuizId = quiz.Id,
                        Title = title,
                        Instructions = $"Extra practice on {topic.Name} for students below {threshold:0.##}% mastery.",
                        TargetType = AssignmentTargetType.SelectedStudents,
                        TargetStudentIds = weakStudentIds.ToList(),
                        Mode = request.Mode,
                        DueAt = request.DueAt,
                        ShuffleQuestions = true,
                        ShuffleAnswers = true,
                        ShowCorrectAnswersAfterDue = true,
                    }
                    , token);
                await _unitOfWork.SaveChangesAsync(token);

                return new RemedialAssignmentResponse
                {
                    AssignmentId = assignment.Id,
                    QuizId = quiz.Id,
                    TargetedStudentIds = weakStudentIds,
                    QuestionCount = drafts.Count,
                };
            }, cancellationToken: cancellationToken);
            await _assignmentRealtimePusher.NotifyAssignmentAsync(response.AssignmentId);
            return response;
        }

        private void EnsureTeacherOrAdmin()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can create remedial assignments.");
            }
        }
    }
}
