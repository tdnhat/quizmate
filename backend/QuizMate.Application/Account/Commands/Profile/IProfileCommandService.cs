using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;

namespace QuizMate.Application.Account.Commands.Profile
{
    internal interface IProfileCommandService : IFeatureService
    {
        Task<int> UpdateAsync(UpdateProfileRequest request, CancellationToken cancellationToken);

        Task<UserResponse> ChangePasswordAsync(ChangePasswordRequest request, CancellationToken cancellationToken);

        Task<AvatarResponse> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken);

        Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken);

        Task<UserResponse> ActivatePersonaAsync(ActivatePersonaRequest request, CancellationToken cancellationToken);

        Task SetDefaultPersonaAsync(SetDefaultPersonaRequest request, CancellationToken cancellationToken);

        Task UpdateStudentProfileAsync(UpdateStudentProfileRequest request, CancellationToken cancellationToken);

        Task UpdateTeacherProfileAsync(UpdateTeacherProfileRequest request, CancellationToken cancellationToken);
    }
}
