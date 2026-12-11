using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments;
using QuizMate.Application.Classrooms;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    internal sealed class AnalyticsCommandService : IAnalyticsCommandService
    {
        private const int SmartPracticeFocusTopicCount = 3;
        private const int GeneratedQuizPassingScore = 50;

        private readonly IStudentTopicMasteryRepository _masteryRepository;
        private readonly IMistakeEntryRepository _mistakeRepository;
        private readonly IParentWeeklyDigestRepository _digestRepository;
        private readonly IQuestionBankRepository _bankRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly ISubjectRepository _subjectRepository;
        private readonly ITopicRepository _topicRepository;
        private readonly IClassroomMemberRepository _memberRepository;
        private readonly IAssignmentRepository _assignmentRepository;
        private readonly IClassroomPermissionChecker _classroomPermissions;
        private readonly IUnrevealedExamReader _unrevealedExams;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public AnalyticsCommandService(IStudentTopicMasteryRepository masteryRepository
            , IMistakeEntryRepository mistakeRepository
            , IParentWeeklyDigestRepository digestRepository
            , IQuestionBankRepository bankRepository
            , IQuizRepository quizRepository
            , ISubjectRepository subjectRepository
            , ITopicRepository topicRepository
            , IClassroomMemberRepository memberRepository
            , IAssignmentRepository assignmentRepository
            , IClassroomPermissionChecker classroomPermissions
            , IUnrevealedExamReader unrevealedExams
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _masteryRepository = masteryRepository;
            _mistakeRepository = mistakeRepository;
            _digestRepository = digestRepository;
            _bankRepository = bankRepository;
            _quizRepository = quizRepository;
            _subjectRepository = subjectRepository;
            _topicRepository = topicRepository;
            _memberRepository = memberRepository;
            _assignmentRepository = assignmentRepository;
            _classroomPermissions = classroomPermissions;
            _unrevealedExams = unrevealedExams;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        /// <summary>
        /// Builds a private quiz from the student's unresolved mistakes and public question bank items on their
        /// weakest topics, then publishes it so the attempt can be submitted with <see cref="ResultSource.SmartPractice"/>.
        /// </summary>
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
                    var hiddenQuizIds = await _unrevealedExams.GetQuizIdsAsync(studentId, token);
                    var mistakes = await _mistakeRepository.GetQuery(entry => entry.StudentId == studentId
                            && !entry.IsResolved
                            && !hiddenQuizIds.Contains(entry.QuizId)
                            && entry.Quiz.SubjectId == subject.Id)
                        .OrderByDescending(entry => entry.WrongCount)
                        .ThenByDescending(entry => entry.LastWrongAt)
                        .ThenBy(entry => entry.Id)
                        .Take(questionCount)
                        .Include(entry => entry.Question)
                            .ThenInclude(question => question.Answers)
                        .AsSplitQuery()
                        .ToListAsync(token);

                    mistakeDrafts = mistakes
                        .Select(entry => entry.Question.ToNewQuestionDraft())
                        .ToList();
                }

                var focusTopicIds = await _masteryRepository.GetQuery(mastery => mastery.StudentId == studentId
                        && mastery.SubjectId == subject.Id)
                    .GroupBy(mastery => mastery.TopicId)
                    .Select(group => new { TopicId = group.Key, Score = group.Average(mastery => mastery.MasteryScore) })
                    .OrderBy(topic => topic.Score)
                    .ThenBy(topic => topic.TopicId)
                    .Take(SmartPracticeFocusTopicCount)
                    .Select(topic => topic.TopicId)
                    .ToListAsync(token);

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

                var bankItems = await _bankRepository.GetListWithAnswersAsync(bankIds, token);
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

        /// <summary>
        /// Targets active classroom members whose mastery of the topic is below the threshold with a private,
        /// published quiz drawn from the question bank items the teacher may use.
        /// </summary>
        public Task<RemedialAssignmentResponse> CreateRemedialAssignmentAsync(int classroomId
            , CreateRemedialAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var teacherId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;

            return _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var classroom = await _classroomPermissions.EnsureCanManageAsync(classroomId, cancellationToken: token);
                if (classroom.IsArchived)
                {
                    throw new BadRequestException("Cannot create assignments in an archived classroom.");
                }

                var topic = await _topicRepository.FindByIdAsync(request.TopicId, token)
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

                var activeStudentIds = await _memberRepository.GetQuery(member => member.ClassroomId == classroomId
                        && member.Status == ClassroomMemberStatus.Active)
                    .Select(member => member.StudentId)
                    .ToListAsync(token);

                var threshold = request.MasteryThreshold;
                var topicId = topic.Id;
                var weakStudentIds = await _masteryRepository.GetQuery(mastery => mastery.TopicId == topicId
                        && activeStudentIds.Contains(mastery.StudentId))
                    .GroupBy(mastery => mastery.StudentId)
                    .Select(group => new { StudentId = group.Key, Score = group.Average(mastery => mastery.MasteryScore) })
                    .Where(student => student.Score < threshold)
                    .OrderBy(student => student.StudentId)
                    .Select(student => student.StudentId)
                    .ToListAsync(token);

                if (weakStudentIds.Count == 0)
                {
                    throw new BadRequestException("No active student in this classroom is below the mastery threshold for this topic.");
                }

                var candidateIds = await _bankRepository.GetQuery(bankItem => bankItem.TopicId == topicId
                        && (isAdmin || bankItem.IsPublic || bankItem.OwnerId == teacherId))
                    .Select(bankItem => bankItem.Id)
                    .ToListAsync(token);
                if (candidateIds.Count == 0)
                {
                    throw new BadRequestException("The question bank has no questions for this topic.");
                }

                ShuffleInPlace(candidateIds);
                var pickedIds = candidateIds.Take(request.QuestionCount).ToList();
                var bankItems = await _bankRepository.GetListWithAnswersAsync(pickedIds, token);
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

                _assignmentRepository.Add(assignment);
                await _unitOfWork.SaveChangesAsync(token);

                return new RemedialAssignmentResponse
                {
                    AssignmentId = assignment.Id,
                    QuizId = quiz.Id,
                    TargetedStudentIds = weakStudentIds,
                    QuestionCount = drafts.Count,
                };
            }, cancellationToken: cancellationToken);
        }

        public async Task MarkWeeklyDigestAsReadAsync(int digestId, CancellationToken cancellationToken)
        {
            EnsureAuthenticated();
            var digest = await _digestRepository.FindByIdAsync(digestId, cancellationToken);
            if (digest == null || digest.ParentId != _currentUser.Id)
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
                var focusIds = await _bankRepository.GetQuery(bankItem => bankItem.SubjectId == subjectId
                        && bankItem.IsPublic
                        && bankItem.TopicId != null
                        && focusTopicIds.Contains(bankItem.TopicId.Value))
                    .Select(bankItem => bankItem.Id)
                    .ToListAsync(cancellationToken);
                ShuffleInPlace(focusIds);
                picked.AddRange(focusIds.Take(count));
            }

            if (picked.Count < count)
            {
                var otherIds = await _bankRepository.GetQuery(bankItem => bankItem.SubjectId == subjectId
                        && bankItem.IsPublic
                        && !picked.Contains(bankItem.Id))
                    .Select(bankItem => bankItem.Id)
                    .ToListAsync(cancellationToken);
                ShuffleInPlace(otherIds);
                picked.AddRange(otherIds.Take(count - picked.Count));
            }

            return picked;
        }

        /// <summary>
        /// Saves the draft before publishing: the draft and its published copy reference each other,
        /// so they cannot be inserted in one SaveChanges.
        /// </summary>
        private async Task<(Quiz Quiz, Quiz Publication)> CreatePublishedPrivateQuizAsync(int ownerId
            , string title
            , string description
            , SubjectSnapshot subject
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

            var slug = await UniqueSlugAsync(title, cancellationToken);
            var quiz = Quiz.Create(ownerId, slug, details, drafts);
            _quizRepository.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            var publication = quiz.Publish(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return (quiz, publication);
        }

        private async Task<SubjectSnapshot> GetActiveSubjectAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepository.GetQuery(candidate => candidate.Id == subjectId)
                    .Select(candidate => new SubjectSnapshot(candidate.Id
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

        private async Task<string> UniqueSlugAsync(string title, CancellationToken cancellationToken)
        {
            var baseSlug = SlugHelper.GenerateSlug(title);
            var slug = baseSlug;
            while (await _quizRepository.SlugExistsAsync(slug, null, cancellationToken))
            {
                slug = $"{baseSlug}-{Guid.NewGuid().ToString("N")[..4]}";
            }

            return slug;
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

        private sealed record SubjectSnapshot(int Id
            , string Name
            , bool IsActive
            , int GradeId
            , int CurriculumId
            , EducationStage EducationStage);
    }
}
