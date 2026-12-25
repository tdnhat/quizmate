using System.Text.Json;
using QuizMate.Application.Abstractions;
using QuizMate.Application.AiChat.Services;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes;
using QuizMate.Application.Quizzes.Commands.Quizzes;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.AiChat.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.AiChat.Commands.AiProposals;

internal sealed class AiProposalCommandService : IAiProposalCommandService
{
    private static readonly JsonSerializerOptions ProposalJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    private readonly IAiConversationRepository _aiConversationRepo;
    private readonly IQuizRepository _quizRepo;
    private readonly IQuizPermissionChecker _quizPermissionChecker;
    private readonly ICurrentUser _currentUser;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _timeProvider;

    public AiProposalCommandService(
        IAiConversationRepository aiConversationRepo,
        IQuizRepository quizRepo,
        IQuizPermissionChecker quizPermissionChecker,
        ICurrentUser currentUser,
        IUnitOfWork unitOfWork,
        TimeProvider timeProvider)
    {
        _aiConversationRepo = aiConversationRepo;
        _quizRepo = quizRepo;
        _quizPermissionChecker = quizPermissionChecker;
        _currentUser = currentUser;
        _unitOfWork = unitOfWork;
        _timeProvider = timeProvider;
    }

    public Task<SaveQuizDraftResponse> ApplyAsync(
        int conversationId,
        int messageId,
        ApplyAiProposalRequest request,
        CancellationToken cancellationToken)
    {
        return _unitOfWork.ExecuteTransactionAsync(async token =>
        {
            var conversation = await _aiConversationRepo.FindOwnedAsync(
                conversationId,
                _currentUser.Id,
                includeMessages: true,
                token)
                ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");

            if (conversation.Mode != AiConversationMode.StudioCopilot)
            {
                throw new BadRequestException("Only Studio Copilot proposals can be applied to a quiz draft.");
            }

            if (conversation.IsArchived)
            {
                throw new ConflictException("Archived conversations cannot be modified.");
            }

            var message = conversation.Messages.FirstOrDefault(item => item.Id == messageId)
                ?? throw new NotFoundException($"AI message {messageId} was not found in this conversation.");

            if (message.ProposalStatus != AiProposalStatus.Pending || string.IsNullOrWhiteSpace(message.ProposalJson))
            {
                throw new ConflictException("Only a pending proposal can be applied.");
            }

            AiProposalPayload? payload;
            try
            {
                payload = JsonSerializer.Deserialize<AiProposalPayload>(message.ProposalJson, ProposalJsonOptions);
            }
            catch (JsonException)
            {
                throw new BadRequestException("Stored proposal payload is malformed.");
            }

            var (validQuestions, validationErrors) = AiProposalValidator.Validate(payload, requireExplanations: false);
            if (validQuestions.Count == 0 || validationErrors.Count > 0)
            {
                throw new BadRequestException("Proposal contains invalid questions and cannot be applied.");
            }

            if (request.QuestionIndices is { Count: > 0 } selectedIndices)
            {
                var orderedUnique = new List<int>(selectedIndices.Count);
                var seen = new HashSet<int>();
                foreach (var index in selectedIndices)
                {
                    if (index < 0 || index >= validQuestions.Count)
                    {
                        throw new BadRequestException($"Question index {index} is out of range for this proposal.");
                    }

                    if (seen.Add(index))
                    {
                        orderedUnique.Add(index);
                    }
                }

                validQuestions = orderedUnique.Select(index => validQuestions[index]).ToList();
            }

            var quizId = conversation.QuizId ?? request.QuizId
                ?? throw new BadRequestException("A target authoring quiz is required to apply this proposal.");

            var quiz = await _quizRepo.GetWithQuestionsAsync(quizId, token)
                ?? throw new NotFoundException($"Quiz {quizId} was not found.");

            _quizPermissionChecker.EnsureCanManage(quiz);
            QuizDraftVersion.EnsureCurrent(quiz, request.ExpectedDraftVersion);

            var action = ResolveAction(request.Action ?? payload?.Action);
            var existingDetails = BuildExistingDetails(quiz);
            var mergedDrafts = MergeQuestions(quiz, validQuestions, action);

            var now = _timeProvider.GetUtcNow().UtcDateTime;
            quiz.SaveDraft(existingDetails, mergedDrafts, strictValidation: false, now);

            if (quiz.PublishedId is int publishedId)
            {
                var publication = await _quizRepo.FindPublishedCopyAsync(quiz.Id, publishedId, token);
                if (publication is not null)
                {
                    quiz.RefreshPublicationState(publication);
                }
            }

            conversation.MarkProposalApplied(messageId);
            await _unitOfWork.SaveChangesAsync(token);

            return ToSaveDraftResponse(quiz);
        }, cancellationToken: cancellationToken);
    }

    public async Task DismissAsync(
        int conversationId,
        int messageId,
        CancellationToken cancellationToken)
    {
        var conversation = await _aiConversationRepo.FindOwnedAsync(
            conversationId,
            _currentUser.Id,
            includeMessages: true,
            cancellationToken)
            ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");

        conversation.DismissProposal(messageId);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private static string ResolveAction(string? action) =>
        string.Equals(action, "ReplaceQuestions", StringComparison.OrdinalIgnoreCase)
            ? "ReplaceQuestions"
            : "Append";

    private static QuizDetails BuildExistingDetails(Quiz quiz) => new(
        quiz.Title,
        quiz.Description,
        quiz.EducationStage,
        quiz.CurriculumId,
        quiz.GradeId,
        quiz.SubjectId,
        quiz.PrimaryTopicId,
        quiz.Thumbnail,
        quiz.TimeMinutes,
        quiz.Difficulty,
        quiz.PassingScore,
        quiz.IsPublic,
        quiz.Tags.ToList(),
        quiz.ExamSettings);

    private static List<QuestionDraft> MergeQuestions(
        Quiz quiz,
        IReadOnlyList<AiProposedQuestion> proposedQuestions,
        string action)
    {
        var drafts = quiz.Questions
            .OrderBy(question => question.Index)
            .Select(ToExistingDraft)
            .ToList();

        if (action == "ReplaceQuestions")
        {
            foreach (var proposed in proposedQuestions)
            {
                var proposedDraft = ToProposedDraft(proposed, quiz.PrimaryTopicId);
                if (proposed.TargetQuestionId is int targetId)
                {
                    var existingIndex = drafts.FindIndex(draft => draft.Id == targetId);
                    if (existingIndex >= 0)
                    {
                        drafts[existingIndex] = proposedDraft with { Id = targetId };
                        continue;
                    }
                }

                drafts.Add(proposedDraft);
            }
        }
        else
        {
            foreach (var proposed in proposedQuestions)
            {
                drafts.Add(ToProposedDraft(proposed, quiz.PrimaryTopicId));
            }
        }

        return drafts;
    }

    private static QuestionDraft ToExistingDraft(Question question) => new(
        question.Id,
        question.Text,
        question.QuestionType,
        question.Points,
        question.ImageUrl,
        question.Explanation,
        question.Answers
            .OrderBy(answer => answer.Index)
            .Select(answer => new AnswerDraft(
                answer.Id,
                answer.Text,
                answer.IsCorrect,
                answer.Explanation,
                answer.MatchText,
                answer.OrderIndex))
            .ToList(),
        question.TimeLimitSeconds,
        question.TopicId,
        question.CognitiveLevel,
        question.ContentFormat,
        question.AudioUrl,
        question.GradingConfig,
        question.OutlineTitle,
        question.SectionName);

    private static QuestionDraft ToProposedDraft(AiProposedQuestion proposed, int? defaultTopicId)
    {
        var questionType = EnumValues.Parse<QuestionType>(proposed.QuestionType, "Question type");
        var cognitiveLevel = EnumValues.Parse<CognitiveLevel>(proposed.CognitiveLevel, "Cognitive level");
        var answers = proposed.Answers
            .Select(answer => new AnswerDraft(
                Id: null,
                Text: answer.Text,
                IsCorrect: answer.IsCorrect,
                Explanation: answer.Explanation,
                MatchText: answer.MatchText,
                OrderIndex: answer.OrderIndex))
            .ToList();

        return new QuestionDraft(
            Id: null,
            Text: proposed.Text,
            QuestionType: questionType,
            Points: proposed.Points,
            ImageUrl: null,
            Explanation: proposed.Explanation,
            Answers: answers,
            TopicId: defaultTopicId,
            CognitiveLevel: cognitiveLevel);
    }

    private static SaveQuizDraftResponse ToSaveDraftResponse(Quiz quiz) => new()
    {
        Id = quiz.Id,
        DraftVersion = quiz.Version,
        Status = quiz.Status.ToString(),
        PublishedId = quiz.PublishedId,
        HasUnpublishedChanges = quiz.HasUnpublishedChanges,
        Questions = quiz.Questions
            .OrderBy(question => question.Index)
            .Select(question => new SaveQuizDraftResponse.DraftQuestionResponse
            {
                Id = question.Id,
                AnswerIds = question.Answers
                    .OrderBy(answer => answer.Index)
                    .Select(answer => answer.Id)
                    .ToList(),
            })
            .ToList(),
    };
}
