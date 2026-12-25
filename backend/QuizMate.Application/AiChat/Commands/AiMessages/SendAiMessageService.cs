using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.AiChat.Context;
using QuizMate.Application.AiChat.Services;
using QuizMate.Application.Common;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Domain.AiChat.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.AiChat.Commands.AiMessages;

internal sealed class SendAiMessageService : ISendAiMessageService
{
    private static readonly JsonSerializerOptions ProposalJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly IAiChatRuntime _aiChatRuntime;
    private readonly IAiConversationRepository _aiConversationRepo;
    private readonly IAiContextAssembler _aiContextAssembler;
    private readonly IStudyTutorContextGuard _studyTutorContextGuard;
    private readonly IRateLimitService _rateLimitService;
    private readonly ICurrentUser _currentUser;
    private readonly IUnitOfWork _unitOfWork;

    public SendAiMessageService(
        IAiChatRuntime aiChatRuntime,
        IAiConversationRepository aiConversationRepo,
        IAiContextAssembler aiContextAssembler,
        IStudyTutorContextGuard studyTutorContextGuard,
        IRateLimitService rateLimitService,
        ICurrentUser currentUser,
        IUnitOfWork unitOfWork)
    {
        _aiChatRuntime = aiChatRuntime;
        _aiConversationRepo = aiConversationRepo;
        _aiContextAssembler = aiContextAssembler;
        _studyTutorContextGuard = studyTutorContextGuard;
        _rateLimitService = rateLimitService;
        _currentUser = currentUser;
        _unitOfWork = unitOfWork;
    }

    public async Task<PreparedAiMessageStream> PrepareAsync(
        int conversationId,
        SendAiMessageRequest request,
        CancellationToken cancellationToken)
    {
        if (!_aiChatRuntime.IsEnabled)
        {
            throw new AiChatUnavailableException();
        }

        await _rateLimitService.HitAsync(RateLimitPolicy.AiChatMessage, _currentUser.Id.ToString(), cancellationToken);

        var conversation = await _aiConversationRepo.FindOwnedAsync(
            conversationId,
            _currentUser.Id,
            includeMessages: true,
            cancellationToken)
            ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");

        if (conversation.IsArchived)
        {
            throw new ConflictException("Archived conversations cannot receive new messages.");
        }

        if (conversation.Mode == AiConversationMode.StudyTutor)
        {
            await _studyTutorContextGuard.EnsureCanAccessAsync(
                _currentUser.Id,
                _currentUser.IsAdmin,
                conversation.ResultId,
                conversation.MistakeEntryId,
                cancellationToken);
        }

        if (request.RequestProposal)
        {
            if (conversation.Mode != AiConversationMode.StudioCopilot)
            {
                throw new BadRequestException("Question proposals are only available in Studio Copilot conversations.");
            }

            if (request.QuestionTypes is { Count: > 0 })
            {
                foreach (var questionType in request.QuestionTypes)
                {
                    EnumValues.Parse<QuestionType>(questionType, "Question type");
                }
            }

            if (request.CognitiveLevels is { Count: > 0 })
            {
                foreach (var cognitiveLevel in request.CognitiveLevels)
                {
                    EnumValues.Parse<CognitiveLevel>(cognitiveLevel, "Cognitive level");
                }
            }
        }

        var turns = await _aiContextAssembler.BuildTurnsAsync(
            conversation,
            request,
            _aiChatRuntime.MaxHistoryMessages,
            cancellationToken);

        var userMessage = conversation.AddUserMessage(request.Content);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new PreparedAiMessageStream(
            conversation.Id,
            _currentUser.Id,
            userMessage.Id,
            request,
            turns);
    }

    public IAsyncEnumerable<AiChatStreamEvent> StreamAsync(
        PreparedAiMessageStream prepared,
        CancellationToken cancellationToken) =>
        prepared.Request.RequestProposal
            ? StreamProposalAsync(prepared, cancellationToken)
            : StreamTextAsync(prepared, cancellationToken);

    private async IAsyncEnumerable<AiChatStreamEvent> StreamTextAsync(
        PreparedAiMessageStream prepared,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var buffer = new StringBuilder();
        int? inputTokens = null;
        int? outputTokens = null;
        Exception? failure = null;

        IAsyncEnumerator<AiChatStreamChunk>? enumerator = null;
        try
        {
            enumerator = _aiChatRuntime
                .StreamCompletionAsync(prepared.Turns, cancellationToken: cancellationToken)
                .GetAsyncEnumerator(cancellationToken);

            while (true)
            {
                bool moved;
                try
                {
                    moved = await enumerator.MoveNextAsync();
                }
                catch (Exception exception)
                {
                    failure = exception;
                    break;
                }

                if (!moved)
                {
                    break;
                }

                var chunk = enumerator.Current;
                if (chunk.InputTokens.HasValue)
                {
                    inputTokens = chunk.InputTokens;
                }

                if (chunk.OutputTokens.HasValue)
                {
                    outputTokens = chunk.OutputTokens;
                }

                if (!string.IsNullOrEmpty(chunk.TextDelta))
                {
                    buffer.Append(chunk.TextDelta);
                    yield return new AiChatStreamEvent(AiChatStreamEventType.Delta, Delta: chunk.TextDelta);
                }
            }
        }
        finally
        {
            if (enumerator is not null)
            {
                await enumerator.DisposeAsync();
            }
        }

        if (failure is OperationCanceledException)
        {
            yield break;
        }

        if (failure is not null)
        {
            yield return new AiChatStreamEvent(
                AiChatStreamEventType.Error,
                UserMessageId: prepared.UserMessageId,
                ErrorMessage: failure is AiChatProviderException providerError
                    ? providerError.Message
                    : "AI chat failed to generate a response.");
            yield break;
        }

        var content = buffer.ToString();
        if (string.IsNullOrWhiteSpace(content))
        {
            yield return new AiChatStreamEvent(
                AiChatStreamEventType.Error,
                UserMessageId: prepared.UserMessageId,
                ErrorMessage: "AI provider returned an empty response.");
            yield break;
        }

        var assistantMessageId = await PersistAssistantMessageAsync(
            prepared.ConversationId,
            prepared.UserId,
            content,
            proposalJson: null,
            inputTokens,
            outputTokens,
            cancellationToken);

        yield return new AiChatStreamEvent(
            AiChatStreamEventType.Done,
            UserMessageId: prepared.UserMessageId,
            AssistantMessageId: assistantMessageId,
            InputTokens: inputTokens,
            OutputTokens: outputTokens);
    }

    private async IAsyncEnumerable<AiChatStreamEvent> StreamProposalAsync(
        PreparedAiMessageStream prepared,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var turns = prepared.Turns.ToList();
        var maxAttempts = 1 + _aiChatRuntime.MaxReaskAttempts;
        var requestedCount = prepared.Request.QuestionCount;
        int? totalInputTokens = null;
        int? totalOutputTokens = null;

        AiProposalPayload? bestPayload = null;
        List<AiProposedQuestion> validQuestions = [];
        List<string> lastErrors = [];
        Exception? failure = null;

        yield return new AiChatStreamEvent(
            AiChatStreamEventType.ToolCall,
            UserMessageId: prepared.UserMessageId,
            ToolName: "inspect_quiz_draft",
            ToolStatus: "completed");

        yield return new AiChatStreamEvent(
            AiChatStreamEventType.ToolCall,
            UserMessageId: prepared.UserMessageId,
            ToolName: "generate_questions",
            ToolStatus: "running");

        for (var attempt = 0; attempt < maxAttempts; attempt++)
        {
            AiChatStructuredResult<AiProposalPayload> result;
            try
            {
                result = await _aiChatRuntime.GenerateStructuredAsync<AiProposalPayload>(
                    turns,
                    cancellationToken: cancellationToken);
            }
            catch (Exception exception)
            {
                failure = exception;
                break;
            }

            if (result.InputTokens.HasValue)
            {
                totalInputTokens = (totalInputTokens ?? 0) + result.InputTokens.Value;
            }

            if (result.OutputTokens.HasValue)
            {
                totalOutputTokens = (totalOutputTokens ?? 0) + result.OutputTokens.Value;
            }

            var (validated, errors) = AiProposalValidator.Validate(result.Value, prepared.Request.IncludeExplanations);
            if (validated.Count >= validQuestions.Count)
            {
                validQuestions = validated;
                bestPayload = result.Value;
                lastErrors = errors;
            }

            var enoughQuestions = requestedCount is null || validQuestions.Count >= requestedCount.Value;
            if (validQuestions.Count > 0 && errors.Count == 0 && enoughQuestions)
            {
                break;
            }

            if (attempt + 1 < maxAttempts)
            {
                var errorSummary = errors.Count > 0
                    ? string.Join("\n- ", errors)
                    : $"Returned {validQuestions.Count} valid question(s), expected {requestedCount}.";
                turns.Add(new AiChatTurn(
                    AiChatTurnRole.User,
                    $"The previous JSON proposal failed validation. Fix all issues and return a complete corrected AiProposalPayload JSON:\n- {errorSummary}"));
            }
        }

        if (failure is OperationCanceledException)
        {
            yield break;
        }

        if (failure is not null && validQuestions.Count == 0)
        {
            yield return new AiChatStreamEvent(
                AiChatStreamEventType.Error,
                UserMessageId: prepared.UserMessageId,
                ErrorMessage: failure is AiChatProviderException providerError
                    ? providerError.Message
                    : "AI chat failed to generate a valid proposal.");
            yield break;
        }

        if (validQuestions.Count == 0 || bestPayload is null)
        {
            var reason = lastErrors.Count > 0 ? string.Join("; ", lastErrors.Take(3)) : "No valid questions returned.";
            yield return new AiChatStreamEvent(
                AiChatStreamEventType.Error,
                UserMessageId: prepared.UserMessageId,
                ErrorMessage: $"AI could not produce a valid question proposal: {reason}");
            yield break;
        }

        var selectedQuestions = requestedCount is int targetCount
            ? validQuestions.Take(targetCount).ToList()
            : validQuestions;
        var missingCount = requestedCount is int reqCount
            ? Math.Max(0, reqCount - selectedQuestions.Count)
            : 0;
        var action = string.Equals(bestPayload.Action, "ReplaceQuestions", StringComparison.OrdinalIgnoreCase)
            ? "ReplaceQuestions"
            : "Append";
        var summary = string.IsNullOrWhiteSpace(bestPayload.Summary)
            ? $"Generated {selectedQuestions.Count} question(s) ready for review."
            : bestPayload.Summary.Trim();

        var finalProposal = new AiProposalPayload(action, summary, selectedQuestions, missingCount);
        var proposalJson = JsonSerializer.Serialize(finalProposal, ProposalJsonOptions);

        var assistantMessageId = await PersistAssistantMessageAsync(
            prepared.ConversationId,
            prepared.UserId,
            summary,
            proposalJson,
            totalInputTokens,
            totalOutputTokens,
            cancellationToken);

        yield return new AiChatStreamEvent(
            AiChatStreamEventType.ToolCall,
            UserMessageId: prepared.UserMessageId,
            ToolName: "generate_questions",
            ToolStatus: "completed");
        yield return new AiChatStreamEvent(AiChatStreamEventType.Delta, Delta: summary);
        yield return new AiChatStreamEvent(
            AiChatStreamEventType.Proposal,
            Proposal: finalProposal,
            UserMessageId: prepared.UserMessageId,
            AssistantMessageId: assistantMessageId);
        yield return new AiChatStreamEvent(
            AiChatStreamEventType.Done,
            UserMessageId: prepared.UserMessageId,
            AssistantMessageId: assistantMessageId,
            InputTokens: totalInputTokens,
            OutputTokens: totalOutputTokens);
    }

    private async Task<int> PersistAssistantMessageAsync(
        int conversationId,
        int userId,
        string content,
        string? proposalJson,
        int? inputTokens,
        int? outputTokens,
        CancellationToken cancellationToken)
    {
        var conversation = await _aiConversationRepo.FindOwnedAsync(
            conversationId,
            userId,
            includeMessages: false,
            cancellationToken)
            ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");

        var assistantMessage = conversation.AddAssistantMessage(content, proposalJson, inputTokens, outputTokens);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return assistantMessage.Id;
    }
}
