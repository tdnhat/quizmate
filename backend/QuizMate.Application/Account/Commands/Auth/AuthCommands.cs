using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Auth
{
    /// <summary>Creates an account with the default role and returns its first token.</summary>
    public record RegisterCommand(RegisterRequest Request) : ICommand<RegisterResponse>;

    internal sealed class RegisterCommandHandler
        : ICommandHandler<RegisterCommand, RegisterResponse>
    {
        private readonly IAuthCommandService _service;

        public RegisterCommandHandler(IAuthCommandService service)
        {
            _service = service;
        }

        public Task<RegisterResponse> HandleAsync(RegisterCommand command, CancellationToken cancellationToken) =>
            _service.RegisterAsync(command.Request, cancellationToken);
    }

    public record LoginCommand(LoginRequest Request) : ICommand<UserResponse>;

    internal sealed class LoginCommandHandler
        : ICommandHandler<LoginCommand, UserResponse>
    {
        private readonly IAuthCommandService _service;

        public LoginCommandHandler(IAuthCommandService service)
        {
            _service = service;
        }

        public Task<UserResponse> HandleAsync(LoginCommand command, CancellationToken cancellationToken) =>
            _service.LoginAsync(command.Request, cancellationToken);
    }
}
