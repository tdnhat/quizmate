using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;

namespace QuizMate.Application.Account
{
    internal interface IAccountService : IFeatureService
    {
        Task<NewUserDto> RegisterAsync(RegisterDto request, CancellationToken cancellationToken = default);

        Task<UserDto> LoginAsync(LoginDto request, CancellationToken cancellationToken = default);

        Task<UserDto> GetCurrentAsync(CancellationToken cancellationToken = default);

        Task<UserDto> UpdateProfileAsync(UpdateProfileDto request, CancellationToken cancellationToken = default);

        Task<UserDto> ChangePasswordAsync(ChangePasswordDto request, CancellationToken cancellationToken = default);

        Task<AvatarResponseDto> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken = default);

        Task<AvatarResponseDto> DestroyAvatarAsync(CancellationToken cancellationToken = default);
    }
}
