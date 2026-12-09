using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;

namespace QuizMate.Application.Account
{
    internal interface IAccountService : IFeatureService
    {
        Task<NewUserDto> RegisterAsync(RegisterDto request);

        Task<UserDto> LoginAsync(LoginDto request);

        Task<UserDto> GetCurrentAsync();

        Task<UserDto> UpdateProfileAsync(UpdateProfileDto request);

        Task<UserDto> ChangePasswordAsync(ChangePasswordDto request);

        Task<AvatarResponseDto> UploadAvatarAsync(IFormFile? file, CancellationToken cancellationToken);

        Task<AvatarResponseDto> DestroyAvatarAsync();
    }
}
