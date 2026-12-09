using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;

namespace QuizMate.Application.Account
{
    internal interface IAccountService : IFeatureService
    {
        Task<RegisterResponse> RegisterAsync(RegisterDto request, CancellationToken cancellationToken = default);

        Task<UserResponse> LoginAsync(LoginDto request, CancellationToken cancellationToken = default);

        Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken = default);

        Task<UserResponse> UpdateProfileAsync(UpdateProfileDto request, CancellationToken cancellationToken = default);

        Task<UserResponse> ChangePasswordAsync(ChangePasswordDto request, CancellationToken cancellationToken = default);

        Task<AvatarResponse> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken = default);

        Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken = default);
    }
}
