using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Auth
{
    public record RegisterCommand(RegisterRequest Request) : ICommand<RegisterResponse>;

    internal sealed class RegisterCommandHandler
        : ICommandHandler<RegisterCommand, RegisterResponse>
    {
        private readonly IAuthCommandService _authCommandService;

        public RegisterCommandHandler(IAuthCommandService authCommandService)
        {
            _authCommandService = authCommandService;
        }

        public Task<RegisterResponse> HandleAsync(RegisterCommand command, CancellationToken cancellationToken) =>
            _authCommandService.RegisterAsync(command.Request, cancellationToken);
    }

    public record LoginCommand(LoginRequest Request, string? ClientIp) : ICommand<UserResponse>;

    internal sealed class LoginCommandHandler
        : ICommandHandler<LoginCommand, UserResponse>
    {
        private readonly IAuthCommandService _authCommandService;

        public LoginCommandHandler(IAuthCommandService authCommandService)
        {
            _authCommandService = authCommandService;
        }

        public Task<UserResponse> HandleAsync(LoginCommand command, CancellationToken cancellationToken) =>
            _authCommandService.LoginAsync(command.Request, command.ClientIp, cancellationToken);
    }
}
