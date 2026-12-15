using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Auth
{
    internal interface IAuthCommandService : IFeatureService
    {
        Task<RegisterResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken);

        Task<UserResponse> LoginAsync(LoginRequest request, string? clientIp, CancellationToken cancellationToken);
    }
}
