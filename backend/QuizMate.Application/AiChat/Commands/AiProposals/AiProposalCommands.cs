using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.AiChat.Commands.AiProposals;

public sealed record ApplyAiProposalCommand(
    int ConversationId,
    int MessageId,
    ApplyAiProposalRequest Request) : ICommand<SaveQuizDraftResponse>;

internal sealed class ApplyAiProposalCommandHandler
    : ICommandHandler<ApplyAiProposalCommand, SaveQuizDraftResponse>
{
    private readonly IAiProposalCommandService _aiProposalCommandService;

    public ApplyAiProposalCommandHandler(IAiProposalCommandService aiProposalCommandService)
    {
        _aiProposalCommandService = aiProposalCommandService;
    }

    public Task<SaveQuizDraftResponse> HandleAsync(
        ApplyAiProposalCommand command,
        CancellationToken cancellationToken) =>
        _aiProposalCommandService.ApplyAsync(
            command.ConversationId,
            command.MessageId,
            command.Request,
            cancellationToken);
}

public sealed record DismissAiProposalCommand(
    int ConversationId,
    int MessageId) : ICommand;

internal sealed class DismissAiProposalCommandHandler
    : ICommandHandler<DismissAiProposalCommand, Unit>
{
    private readonly IAiProposalCommandService _aiProposalCommandService;

    public DismissAiProposalCommandHandler(IAiProposalCommandService aiProposalCommandService)
    {
        _aiProposalCommandService = aiProposalCommandService;
    }

    public async Task<Unit> HandleAsync(
        DismissAiProposalCommand command,
        CancellationToken cancellationToken)
    {
        await _aiProposalCommandService.DismissAsync(
            command.ConversationId,
            command.MessageId,
            cancellationToken);
        return Unit.Value;
    }
}
