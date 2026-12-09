using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Profile
{
    internal interface IProfileCommandService : IFeatureService
    {
        Task<UserResponse> UpdateAsync(UpdateProfileRequest request, CancellationToken cancellationToken);

        Task<UserResponse> ChangePasswordAsync(ChangePasswordRequest request, CancellationToken cancellationToken);

        Task<AvatarResponse> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken);

        Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken);
    }
}
