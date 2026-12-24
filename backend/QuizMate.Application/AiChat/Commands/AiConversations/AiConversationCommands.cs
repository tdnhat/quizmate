using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;

namespace QuizMate.Application.AiChat.Commands.AiConversations;

public sealed record CreateAiConversationCommand(CreateAiConversationRequest Request)
    : ICommand<AiConversationDetailsResponse>;

internal sealed class CreateAiConversationCommandHandler
    : ICommandHandler<CreateAiConversationCommand, AiConversationDetailsResponse>
{
    private readonly IAiConversationCommandService _aiConversationCommandService;

    public CreateAiConversationCommandHandler(IAiConversationCommandService aiConversationCommandService)
    {
        _aiConversationCommandService = aiConversationCommandService;
    }

    public Task<AiConversationDetailsResponse> HandleAsync(
        CreateAiConversationCommand command,
        CancellationToken cancellationToken) =>
        _aiConversationCommandService.CreateAsync(command.Request, cancellationToken);
}

public sealed record RenameAiConversationCommand(int ConversationId, RenameAiConversationRequest Request)
    : ICommand<AiConversationSummaryResponse>;

internal sealed class RenameAiConversationCommandHandler
    : ICommandHandler<RenameAiConversationCommand, AiConversationSummaryResponse>
{
    private readonly IAiConversationCommandService _aiConversationCommandService;

    public RenameAiConversationCommandHandler(IAiConversationCommandService aiConversationCommandService)
    {
        _aiConversationCommandService = aiConversationCommandService;
    }

    public Task<AiConversationSummaryResponse> HandleAsync(
        RenameAiConversationCommand command,
        CancellationToken cancellationToken) =>
        _aiConversationCommandService.RenameAsync(command.ConversationId, command.Request, cancellationToken);
}

public sealed record ArchiveAiConversationCommand(int ConversationId) : ICommand;

internal sealed class ArchiveAiConversationCommandHandler
    : ICommandHandler<ArchiveAiConversationCommand, Unit>
{
    private readonly IAiConversationCommandService _aiConversationCommandService;

    public ArchiveAiConversationCommandHandler(IAiConversationCommandService aiConversationCommandService)
    {
        _aiConversationCommandService = aiConversationCommandService;
    }

    public async Task<Unit> HandleAsync(
        ArchiveAiConversationCommand command,
        CancellationToken cancellationToken)
    {
        await _aiConversationCommandService.ArchiveAsync(command.ConversationId, cancellationToken);
        return Unit.Value;
    }
}
