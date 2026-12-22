using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.AiChat.Services;
using QuizMate.Application.Common;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.AiChat.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.AiChat.Commands.AiConversations;

internal sealed class AiConversationCommandService : IAiConversationCommandService
{
    private readonly IAiConversationRepository _aiConversationRepo;
    private readonly IQuizRepository _quizRepo;
    private readonly ITopicRepository _topicRepo;
    private readonly IQuizPermissionChecker _quizPermissionChecker;
    private readonly IStudyTutorContextGuard _studyTutorContextGuard;
    private readonly ICurrentUser _currentUser;
    private readonly IUnitOfWork _unitOfWork;

    public AiConversationCommandService(
        IAiConversationRepository aiConversationRepo,
        IQuizRepository quizRepo,
        ITopicRepository topicRepo,
        IQuizPermissionChecker quizPermissionChecker,
        IStudyTutorContextGuard studyTutorContextGuard,
        ICurrentUser currentUser,
        IUnitOfWork unitOfWork)
    {
        _aiConversationRepo = aiConversationRepo;
        _quizRepo = quizRepo;
        _topicRepo = topicRepo;
        _quizPermissionChecker = quizPermissionChecker;
        _studyTutorContextGuard = studyTutorContextGuard;
        _currentUser = currentUser;
        _unitOfWork = unitOfWork;
    }

    public async Task<AiConversationDetailsResponse> CreateAsync(
        CreateAiConversationRequest request,
        CancellationToken cancellationToken)
    {
        var mode = EnumValues.Parse<AiConversationMode>(request.Mode, "Conversation mode");

        if (mode == AiConversationMode.StudioCopilot && request.QuizId is int quizId)
        {
            var quiz = await _quizRepo.GetQuery()
                .SingleOrDefaultAsync(item => item.Id == quizId, cancellationToken)
                ?? throw new NotFoundException($"Quiz {quizId} was not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);
        }

        if (mode == AiConversationMode.StudyTutor)
        {
            await _studyTutorContextGuard.EnsureCanAccessAsync(
                _currentUser.Id,
                _currentUser.IsAdmin,
                request.ResultId,
                request.MistakeEntryId,
                cancellationToken);
        }

        if (request.TopicId is int topicId)
        {
            var visible = await _topicRepo
                .GetActiveVisibleByIdQuery(topicId, _currentUser.Id, _currentUser.IsAdmin)
                .AnyAsync(cancellationToken);
            if (!visible)
            {
                throw new BadRequestException("Select an available topic.");
            }
        }

        var conversation = AiConversation.Create(
            _currentUser.Id,
            mode,
            request.Title,
            request.QuizId,
            request.TopicId,
            request.ResultId,
            request.MistakeEntryId);

        _aiConversationRepo.Add(conversation);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new AiConversationDetailsResponse(
            conversation.Id,
            conversation.Mode.ToString(),
            conversation.Title,
            conversation.QuizId,
            conversation.TopicId,
            conversation.ResultId,
            conversation.MistakeEntryId,
            conversation.IsArchived,
            conversation.CreatedAt,
            conversation.UpdatedAt,
            []);
    }

    public async Task<AiConversationSummaryResponse> RenameAsync(
        int conversationId,
        RenameAiConversationRequest request,
        CancellationToken cancellationToken)
    {
        var conversation = await _aiConversationRepo.FindOwnedAsync(
            conversationId,
            _currentUser.Id,
            includeMessages: false,
            cancellationToken)
            ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");

        conversation.Rename(request.Title);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var messageCount = await _aiConversationRepo
            .QueryCollection(conversation, item => item.Messages)
            .CountAsync(cancellationToken);

        return new AiConversationSummaryResponse(
            conversation.Id,
            conversation.Mode.ToString(),
            conversation.Title,
            conversation.QuizId,
            conversation.TopicId,
            conversation.ResultId,
            conversation.MistakeEntryId,
            conversation.IsArchived,
            messageCount,
            conversation.CreatedAt,
            conversation.UpdatedAt);
    }

    public async Task ArchiveAsync(int conversationId, CancellationToken cancellationToken)
    {
        var conversation = await _aiConversationRepo.FindOwnedAsync(
            conversationId,
            _currentUser.Id,
            includeMessages: false,
            cancellationToken)
            ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");

        conversation.Archive();
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
