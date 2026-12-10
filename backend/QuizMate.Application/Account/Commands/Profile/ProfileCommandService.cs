using Microsoft.AspNetCore.Identity;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Account;
using QuizMate.Application.Account.Jobs;
using QuizMate.Application.Common;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Profile
{
    internal sealed class ProfileCommandService : IProfileCommandService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly IAccountUserReader _accountUsers;
        private readonly IUserSecurityStampCache _securityStamps;
        private readonly IImageStorage _imageStorage;
        private readonly ILogger<ProfileCommandService> _logger;
        private readonly OnDeleteAvatarImageJob _onDeleteAvatarImageJob;
        private readonly IStudentProfileRepository _studentProfileRepository;
        private readonly ITeacherProfileRepository _teacherProfileRepository;
        private readonly ICurriculumRepository _curriculumRepository;
        private readonly IGradeRepository _gradeRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public ProfileCommandService(UserManager<AppUser> userManager
            , IAccountUserReader accountUsers
            , IUserSecurityStampCache securityStamps
            , IImageStorage imageStorage
            , ILogger<ProfileCommandService> logger
            , OnDeleteAvatarImageJob onDeleteAvatarImageJob
            , IStudentProfileRepository studentProfileRepository
            , ITeacherProfileRepository teacherProfileRepository
            , ICurriculumRepository curriculumRepository
            , IGradeRepository gradeRepository
            , IUnitOfWork unitOfWork
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _userManager = userManager;
            _accountUsers = accountUsers;
            _securityStamps = securityStamps;
            _imageStorage = imageStorage;
            _logger = logger;
            _onDeleteAvatarImageJob = onDeleteAvatarImageJob;
            _studentProfileRepository = studentProfileRepository;
            _teacherProfileRepository = teacherProfileRepository;
            _curriculumRepository = curriculumRepository;
            _gradeRepository = gradeRepository;
            _unitOfWork = unitOfWork;
            _backgroundJobManager = backgroundJobManager;
        }

        public async Task<int> UpdateAsync(UpdateProfileRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(request.UserName) && request.UserName != user.UserName &&
                await _userManager.FindByNameAsync(request.UserName) is { } nameOwner && nameOwner.Id != user.Id)
            {
                throw AccountConflictException.DuplicateUserName();
            }
            if (!string.IsNullOrWhiteSpace(request.Email) && request.Email != user.Email &&
                await _userManager.FindByEmailAsync(request.Email) is { } emailOwner && emailOwner.Id != user.Id)
            {
                throw AccountConflictException.DuplicateEmail();
            }

            user.UpdateProfile(request.DisplayName, request.Email, request.UserName, request.PhoneNumber);
            (await _userManager.UpdateAsync(user)).EnsureSucceeded();
            return user.Id;
        }

        /// <summary>Identity rotates the security stamp on a password change, so every earlier token stops validating.</summary>
        public async Task<UserResponse> ChangePasswordAsync(ChangePasswordRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            if (!await _userManager.CheckPasswordAsync(user, request.CurrentPassword))
            {
                throw new BadRequestException("Current password is incorrect");
            }

            (await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword)).EnsureSucceeded();
            await _securityStamps.InvalidateAsync(user.Id, cancellationToken);
            return await _accountUsers.ToUserResponseAsync(user, cancellationToken);
        }

        /// <summary>Retires the old image only after the profile update succeeds.</summary>
        public async Task<AvatarResponse> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }
            if (!await ImageFileValidator.IsSupportedImageAsync(file, cancellationToken))
            {
                throw new BadRequestException("Avatar must be a JPG, PNG, GIF, or WebP image with a matching file extension.");
            }

            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            var previousAvatarUrl = user.HasDefaultAvatar ? null : user.AvatarUrl;

            var avatarUrl = await _imageStorage.UploadUserAvatarAsync(file, cancellationToken);
            user.SetUploadedAvatar(avatarUrl);
            var update = await _userManager.UpdateAsync(user);
            if (!update.Succeeded && previousAvatarUrl != avatarUrl)
            {
                await DeleteAvatarImageAsync(user.Id, avatarUrl, cancellationToken);
            }

            update.EnsureSucceeded();
            if (previousAvatarUrl != null && previousAvatarUrl != avatarUrl)
            {
                await DeleteAvatarImageAsync(user.Id, previousAvatarUrl, cancellationToken);
            }

            return new AvatarResponse { AvatarUrl = avatarUrl };
        }

        public async Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            if (user.HasDefaultAvatar)
            {
                throw new BadRequestException("No custom avatar to delete");
            }

            var previousAvatarUrl = user.AvatarUrl;
            user.ResetAvatar();
            (await _userManager.UpdateAsync(user)).EnsureSucceeded();
            await DeleteAvatarImageAsync(user.Id, previousAvatarUrl, cancellationToken);
            return new AvatarResponse { AvatarUrl = user.AvatarUrl };
        }

        public async Task<UserResponse> ActivatePersonaAsync(ActivatePersonaRequest request, CancellationToken cancellationToken)
        {
            if (!Enum.IsDefined(request.Persona) || request.Persona == PersonaType.Admin)
            {
                throw new BadRequestException($"Persona '{request.Persona}' cannot be self-activated.");
            }

            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            var roleName = request.Persona.ToString();

            cancellationToken.ThrowIfCancellationRequested();
            if (!await _userManager.IsInRoleAsync(user, roleName))
            {
                await _unitOfWork.ExecuteTransactionAsync(async ct =>
                {
                    ct.ThrowIfCancellationRequested();
                    (await _userManager.AddToRoleAsync(user, roleName)).EnsureSucceeded();

                    if (request.Persona == PersonaType.Student
                        && await _studentProfileRepository.FindByUserIdAsync(user.Id, ct) == null)
                    {
                        _studentProfileRepository.Add(StudentProfile.Create(user.Id));
                    }
                    else if (request.Persona == PersonaType.Teacher
                        && await _teacherProfileRepository.FindByUserIdAsync(user.Id, ct) == null)
                    {
                        _teacherProfileRepository.Add(TeacherProfile.Create(user.Id));
                    }

                    await _unitOfWork.SaveChangesAsync(ct);
                }, cancellationToken: cancellationToken);

                await _securityStamps.InvalidateAsync(user.Id, cancellationToken);
            }

            return await _accountUsers.ToUserResponseAsync(user, cancellationToken);
        }

        public async Task SetDefaultPersonaAsync(SetDefaultPersonaRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();

            if (!await _userManager.IsInRoleAsync(user, request.Persona.ToString()))
            {
                throw new ForbiddenException($"You have not activated the '{request.Persona}' persona.");
            }

            user.SetDefaultPersona(request.Persona);
            (await _userManager.UpdateAsync(user)).EnsureSucceeded();
        }

        public async Task UpdateStudentProfileAsync(UpdateStudentProfileRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            if (request.CurriculumId.HasValue
                && !await _curriculumRepository.AnyAsync(curriculum => curriculum.Id == request.CurriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (request.GradeId.HasValue
                && !await _gradeRepository.AnyAsync(grade => grade.Id == request.GradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            var profile = await _studentProfileRepository.FindByUserIdAsync(user.Id, cancellationToken);
            if (profile == null)
            {
                profile = StudentProfile.Create(user.Id
                    , request.EducationStage
                    , request.CurriculumId
                    , request.GradeId
                    , request.LearningGoal);
                _studentProfileRepository.Add(profile);
            }
            else
            {
                profile.Update(request.EducationStage
                    , request.CurriculumId
                    , request.GradeId
                    , request.LearningGoal);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task UpdateTeacherProfileAsync(UpdateTeacherProfileRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUsers.GetCurrentAsync(cancellationToken);
            var profile = await _teacherProfileRepository.FindByUserIdAsync(user.Id, cancellationToken);
            if (profile == null)
            {
                profile = TeacherProfile.Create(user.Id
                    , request.Bio
                    , request.Specialization
                    , request.OrganizationName);
                _teacherProfileRepository.Add(profile);
            }
            else
            {
                profile.Update(request.Bio, request.Specialization, request.OrganizationName);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task DeleteAvatarImageAsync(int userId, string avatarUrl, CancellationToken cancellationToken)
        {
            var publicId = _imageStorage.GetPublicId(avatarUrl);
            if (_backgroundJobManager != null)
            {
                try
                {
                    _backgroundJobManager.Enqueue<OnDeleteAvatarImageJob>(_ => _.ExecuteAsync(publicId, CancellationToken.None));
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Could not enqueue avatar cleanup for user {UserId}", userId);
                }
            }

            try
            {
                await _onDeleteAvatarImageJob.ExecuteAsync(publicId, cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not delete an unused avatar image for user {UserId}", userId);
            }
        }
    }
}
