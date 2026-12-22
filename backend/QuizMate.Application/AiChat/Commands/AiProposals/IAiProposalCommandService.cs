using QuizMate.Application.Abstractions;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.AiChat.Commands.AiProposals;

internal interface IAiProposalCommandService : IFeatureService
{
    Task<SaveQuizDraftResponse> ApplyAsync(
        int conversationId,
        int messageId,
        ApplyAiProposalRequest request,
        CancellationToken cancellationToken);

    Task DismissAsync(
        int conversationId,
        int messageId,
        CancellationToken cancellationToken);
}
