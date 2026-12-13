using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Assignments.Realtime;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments;
using QuizMate.Application.Classrooms;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    internal sealed class AnalyticsCommandService : IAnalyticsCommandService
    {
        private const int SmartPracticeFocusTopicCount = 3;
        private const int GeneratedQuizPassingScore = 50;

        private readonly IStudentTopicMasteryRepository _studentTopicMasteryRepo;
        private readonly IMistakeEntryRepository _mistakeEntryRepo;
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IParentWeeklyDigestRepository _parentWeeklyDigestRepo;
        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IAssignmentRealtimePusher _assignmentRealtimePusher;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IUnrevealedExamProvider _unrevealedExamProvider;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public AnalyticsCommandService(IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IMistakeEntryRepository mistakeEntryRepo
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IQuestionBankRepository questionBankRepo
            , IQuizRepository quizRepo
            , ISubjectRepository subjectRepo
            , ITopicRepository topicRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IAssignmentRepository assignmentRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , IUnrevealedExamProvider unrevealedExamProvider
            , IAssignmentRealtimePusher assignmentRealtimePusher
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _mistakeEntryRepo = mistakeEntryRepo;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _questionBankRepo = questionBankRepo;
            _quizRepo = quizRepo;
            _subjectRepo = subjectRepo;
            _topicRepo = topicRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _assignmentRepo = assignmentRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _unrevealedExamProvider = unrevealedExamProvider;
            _assignmentRealtimePusher = assignmentRealtimePusher;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public Task<SmartPracticeResponse> CreateSmartPracticeAsync(CreateSmartPracticeRequest request
            , CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var studentId = _currentUser.Id;

            return _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var subject = await GetActiveSubjectAsync(request.SubjectId, cancellationToken: token);
                var questionCount = request.QuestionCount;

                var mistakeDrafts = new List<QuestionDraft>();
                if (request.PrioritizeMistakes)
                {
                    // Practising a hidden exam's mistakes would tell the student which of their answers were wrong.
                    var hiddenQuizIds = await _unrevealedExamProvider.GetQuizIdsAsync(studentId, token);
                    var mistakes = await _mistakeEntryRepo.GetTopUnresolvedForSubjectAsync(studentId
                        , subject.Id
                        , hiddenQuizIds
                        , questionCount
                        , token);

                    mistakeDrafts = mistakes
                        .Select(entry => entry.Question.ToNewQuestionDraft())
                        .ToList();
                }

                var focusTopicIds = await _studentTopicMasteryRepo.GetWeakestTopicIdsAsync(studentId
                    , subject.Id
                    , SmartPracticeFocusTopicCount
                    , token);

                // Mistakes fill at most half the quiz up front; the question bank fills the rest,
                // and leftover mistakes top up whatever the bank cannot supply.
                var mistakeQuota = request.PrioritizeMistakes
                    ? Math.Min(mistakeDrafts.Count, (questionCount + 1) / 2)
                    : 0;
                var bankIds = await PickPublicBankItemIdsAsync(subject.Id
                    , focusTopicIds
                    , questionCount - mistakeQuota
                    , token);
                var mistakeCount = Math.Min(mistakeDrafts.Count, questionCount - bankIds.Count);

                var bankItems = await _questionBankRepo.GetListWithAnswersAsync(bankIds, token);
                var itemsById = bankItems.ToDictionary(bankItem => bankItem.Id);
                var drafts = mistakeDrafts.Take(mistakeCount)
                    .Concat(bankIds.Select(bankId => itemsById[bankId].ToQuestionDraft()))
                    .ToList();

                if (drafts.Count == 0)
                {
                    throw new BadRequestException("Not enough questions to build a smart practice for this subject yet.");
                }

                var title = $"Smart practice: {subject.Name} ({Now:yyyy-MM-dd})";
                var (quiz, publication) = await CreatePublishedPrivateQuizAsync(studentId
                    , title
                    , "Generated from your weak topics and mistake notebook."
                    , subject
                    , focusTopicIds.Count > 0 ? focusTopicIds[0] : null
                    , drafts
                    , token);

                return new SmartPracticeResponse
                {
                    QuizId = quiz.Id,
                    PublishedId = publication.Id,
                    QuestionCount = drafts.Count,
                    FromMistakesCount = mistakeCount,
                    FromQuestionBankCount = bankIds.Count,
                    FocusTopicIds = focusTopicIds,
                };
            }, cancellationToken: cancellationToken);
        }

        public async Task<RemedialAssignmentResponse> CreateRemedialAssignmentAsync(int classroomId
            , CreateRemedialAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var teacherId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;

            var response = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken: token);
                if (classroom.IsArchived)
                {
                    throw new BadRequestException("Cannot create assignments in an archived classroom.");
                }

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

                var subject = await GetActiveSubjectAsync(topic.SubjectId, token);

                var activeStudentIds = await _classroomMemberRepo.GetActiveStudentIdsAsync(classroomId, token);

                var threshold = request.MasteryThreshold;
                var topicId = topic.Id;
                var weakStudentIds = await _studentTopicMasteryRepo.GetWeakStudentIdsAsync(topicId
                    , activeStudentIds
                    , threshold
                    , token);

                if (weakStudentIds.Count == 0)
                {
                    throw new BadRequestException("No active student in this classroom is below the mastery threshold for this topic.");
                }

                var candidateIds = await _questionBankRepo.GetAccessibleIdsByTopicAsync(topicId
                    , teacherId
                    , isAdmin
                    , token);
                if (candidateIds.Count == 0)
                {
                    throw new BadRequestException("The question bank has no questions for this topic.");
                }

                ShuffleInPlace(candidateIds);
                var pickedIds = candidateIds.Take(request.QuestionCount).ToList();
                var bankItems = await _questionBankRepo.GetListWithAnswersAsync(pickedIds, token);
                var itemsById = bankItems.ToDictionary(bankItem => bankItem.Id);
                var drafts = pickedIds.Select(bankId => itemsById[bankId].ToQuestionDraft()).ToList();

                var title = string.IsNullOrWhiteSpace(request.Title)
                    ? $"Remedial practice: {topic.Name}"
                    : request.Title.Trim();
                if (title.Length > Assignment.TitleMaxLength)
                {
                    title = title[..Assignment.TitleMaxLength];
                }

                var (quiz, publication) = await CreatePublishedPrivateQuizAsync(teacherId
                    , title
                    , $"Remedial practice for {topic.Name}."
                    , subject
                    , topicId
                    , drafts
                    , token);

                var assignment = Assignment.Create(classroomId
                    , quiz.Id
                    , publication.Id
                    , teacherId
                    , title
                    , $"Extra practice on {topic.Name} for students below {threshold:0.##}% mastery."
                    , AssignmentTargetType.SelectedStudents
                    , null
                    , weakStudentIds
                    , request.Mode
                    , null
                    , request.DueAt
                    , null
                    , shuffleQuestions: true
                    , shuffleAnswers: true
                    , showCorrectAnswersAfterDue: true);

                _assignmentRepo.Add(assignment);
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

        public async Task MarkWeeklyDigestAsReadAsync(int digestId, CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var digest = await _parentWeeklyDigestRepo.FindByIdAsync(digestId, cancellationToken);
            if (digest == null || digest.ParentId != _currentUser.Id
                || !await _parentStudentLinkRepo.HasActiveLinkAsync(_currentUser.Id, digest.StudentId, cancellationToken))
            {
                throw new NotFoundException("Weekly digest not found.");
            }

            digest.MarkAsRead();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<List<int>> PickPublicBankItemIdsAsync(int subjectId
            , IReadOnlyCollection<int> focusTopicIds
            , int count
            , CancellationToken cancellationToken)
        {
            if (count <= 0)
            {
                return [];
            }

            var picked = new List<int>();
            if (focusTopicIds.Count > 0)
            {
                var focusIds = await _questionBankRepo.GetPublicIdsBySubjectAsync(subjectId
                    , focusTopicIds
                    , null
                    , cancellationToken);
                ShuffleInPlace(focusIds);
                picked.AddRange(focusIds.Take(count));
            }

            if (picked.Count < count)
            {
                var otherIds = await _questionBankRepo.GetPublicIdsBySubjectAsync(subjectId
                    , null
                    , picked
                    , cancellationToken);
                ShuffleInPlace(otherIds);
                picked.AddRange(otherIds.Take(count - picked.Count));
            }

            return picked;
        }

        private async Task<(Quiz Quiz, Quiz Publication)> CreatePublishedPrivateQuizAsync(int ownerId
            , string title
            , string description
            , ActiveSubject subject
            , int? primaryTopicId
            , IReadOnlyCollection<QuestionDraft> drafts
            , CancellationToken cancellationToken)
        {
            var details = new QuizDetails(title
                , description
                , subject.EducationStage
                , subject.CurriculumId
                , subject.GradeId
                , subject.Id
                , primaryTopicId
                , null
                , null
                , QuizDifficulty.Intermediate
                , GeneratedQuizPassingScore
                , false
                , []);

            var quiz = Quiz.Create(ownerId, details, drafts);
            _quizRepo.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            var publication = quiz.Publish(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return (quiz, publication);
        }

        private async Task<ActiveSubject> GetActiveSubjectAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepo.GetQuery(candidate => candidate.Id == subjectId)
                    .Select(candidate => new ActiveSubject(candidate.Id
                        , candidate.Name
                        , candidate.IsActive
                        , candidate.GradeId
                        , candidate.Grade.CurriculumId
                        , candidate.Grade.EducationStage))
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Subject not found.");

            if (!subject.IsActive)
            {
                throw new BadRequestException("Selected subject is inactive.");
            }

            return subject;
        }

        private static void ShuffleInPlace<T>(IList<T> list)
        {
            for (var index = list.Count - 1; index > 0; index--)
            {
                var swapIndex = Random.Shared.Next(index + 1);
                (list[index], list[swapIndex]) = (list[swapIndex], list[index]);
            }
        }

        private void EnsureAuthenticated()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }
        }

        private void EnsureTeacherOrAdmin()
        {
            EnsureAuthenticated();
            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can create remedial assignments.");
            }
        }

        private sealed record ActiveSubject(int Id
            , string Name
            , bool IsActive
            , int GradeId
            , int CurriculumId
            , EducationStage EducationStage);
    }
}
