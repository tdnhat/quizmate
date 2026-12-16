using Microsoft.AspNetCore.Identity;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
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
        private readonly IAccountUserProvider _accountUserProvider;
        private readonly IUserSecurityStampCache _userSecurityStampCache;
        private readonly IImageStorage _imageStorage;
        private readonly ILogger<ProfileCommandService> _logger;
        private readonly IAvatarCleanupQueue _avatarCleanupQueue;
        private readonly IStudentProfileRepository _studentProfileRepo;
        private readonly ITeacherProfileRepository _teacherProfileRepo;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly IUnitOfWork _unitOfWork;

        public ProfileCommandService(UserManager<AppUser> userManager
            , IAccountUserProvider accountUserProvider
            , IUserSecurityStampCache userSecurityStampCache
            , IImageStorage imageStorage
            , ILogger<ProfileCommandService> logger
            , IAvatarCleanupQueue avatarCleanupQueue
            , IStudentProfileRepository studentProfileRepo
            , ITeacherProfileRepository teacherProfileRepo
            , ICurriculumRepository curriculumRepo
            , ISubjectRepository subjectRepo
            , IGradeRepository gradeRepo
            , IUnitOfWork unitOfWork)
        {
            _userManager = userManager;
            _accountUserProvider = accountUserProvider;
            _userSecurityStampCache = userSecurityStampCache;
            _imageStorage = imageStorage;
            _logger = logger;
            _avatarCleanupQueue = avatarCleanupQueue;
            _studentProfileRepo = studentProfileRepo;
            _teacherProfileRepo = teacherProfileRepo;
            _curriculumRepo = curriculumRepo;
            _subjectRepo = subjectRepo;
            _gradeRepo = gradeRepo;
            _unitOfWork = unitOfWork;
        }

        public async Task<int> UpdateAsync(UpdateProfileRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);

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

        public async Task<UserResponse> ChangePasswordAsync(ChangePasswordRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            if (!await _userManager.CheckPasswordAsync(user, request.CurrentPassword))
            {
                throw new BadRequestException("Current password is incorrect");
            }

            (await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword)).EnsureSucceeded();
            await _userSecurityStampCache.InvalidateAsync(user.Id, cancellationToken);
            return await _accountUserProvider.ToUserResponseAsync(user, cancellationToken);
        }

        public async Task<AvatarResponse> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }
            if (!ImageFileValidator.IsWithinSizeLimit(file))
            {
                throw new BadRequestException(ImageFileValidator.TooLargeMessage);
            }
            if (!await ImageFileValidator.IsSupportedImageAsync(file, cancellationToken))
            {
                throw new BadRequestException("Avatar must be a JPG, PNG, GIF, or WebP image with a matching file extension.");
            }

            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            var previousAvatarUrl = user.HasDefaultAvatar ? null : user.AvatarUrl;

            var avatarUrl = await _imageStorage.UploadUserAvatarAsync(file, cancellationToken);
            user.SetUploadedAvatar(avatarUrl);
            var update = await _userManager.UpdateAsync(user);
            if (!update.Succeeded && previousAvatarUrl != avatarUrl)
            {
                QueueAvatarCleanup(user.Id, avatarUrl);
            }

            update.EnsureSucceeded();
            if (previousAvatarUrl != null && previousAvatarUrl != avatarUrl)
            {
                QueueAvatarCleanup(user.Id, previousAvatarUrl);
            }

            return new AvatarResponse { AvatarUrl = avatarUrl };
        }

        public async Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken)
        {
            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            if (user.HasDefaultAvatar)
            {
                throw new BadRequestException("No custom avatar to delete");
            }

            var previousAvatarUrl = user.AvatarUrl;
            user.ResetAvatar();
            (await _userManager.UpdateAsync(user)).EnsureSucceeded();
            QueueAvatarCleanup(user.Id, previousAvatarUrl);
            return new AvatarResponse { AvatarUrl = user.AvatarUrl };
        }

        public async Task<UserResponse> ActivatePersonaAsync(ActivatePersonaRequest request, CancellationToken cancellationToken)
        {
            if (!Enum.IsDefined(request.Persona) || request.Persona == PersonaType.Admin)
            {
                throw new BadRequestException($"Persona '{request.Persona}' cannot be self-activated.");
            }

            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            if (user.IsManagedChild && request.Persona != PersonaType.Student)
            {
                throw new ForbiddenException("A managed child account cannot activate other personas.");
            }

            var roleName = request.Persona.ToString();

            cancellationToken.ThrowIfCancellationRequested();
            if (!await _userManager.IsInRoleAsync(user, roleName))
            {
                await _unitOfWork.ExecuteTransactionAsync(async ct =>
                {
                    ct.ThrowIfCancellationRequested();
                    (await _userManager.AddToRoleAsync(user, roleName)).EnsureSucceeded();

                    if (request.Persona == PersonaType.Student
                        && await _studentProfileRepo.FindByUserIdAsync(user.Id, ct) == null)
                    {
                        _studentProfileRepo.Add(StudentProfile.Create(user.Id,
                            curriculumId: await StudentCurriculum.ResolveAsync(_curriculumRepo, _gradeRepo, null, null, ct)));
                    }
                    else if (request.Persona == PersonaType.Teacher
                        && await _teacherProfileRepo.FindByUserIdAsync(user.Id, ct) == null)
                    {
                        _teacherProfileRepo.Add(TeacherProfile.Create(user.Id));
                    }

                    await _unitOfWork.SaveChangesAsync(ct);
                }, cancellationToken: cancellationToken);

                await _userSecurityStampCache.InvalidateAsync(user.Id, cancellationToken);
            }

            return await _accountUserProvider.ToUserResponseAsync(user, cancellationToken);
        }

        public async Task SetDefaultPersonaAsync(SetDefaultPersonaRequest request, CancellationToken cancellationToken)
        {
            if (!Enum.IsDefined(request.Persona))
            {
                throw new BadRequestException($"Persona '{request.Persona}' is not valid.");
            }

            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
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
            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            await StudentCurriculum.ValidateFavoritesAsync(_subjectRepo, request.GradeId,
                request.FavoriteSubjectIds, cancellationToken);
            int? curriculumId = request.CurriculumId.HasValue || request.GradeId.HasValue
                ? await StudentCurriculum.ResolveAsync(_curriculumRepo, _gradeRepo,
                    request.CurriculumId, request.GradeId, cancellationToken)
                : null;

            var profile = await _studentProfileRepo.FindByUserIdAsync(user.Id, cancellationToken);
            if (profile == null)
            {
                profile = StudentProfile.Create(user.Id
                    , request.EducationStage
                    , curriculumId
                    , request.GradeId
                    , request.LearningGoal);
                _studentProfileRepo.Add(profile);
            }
            else
            {
                profile.Update(request.EducationStage
                    , curriculumId
                    , request.GradeId
                    , request.LearningGoal);
            }

            profile.SetPreferences(request.FavoriteSubjectIds, request.OnboardingDismissed);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task UpdateTeacherProfileAsync(UpdateTeacherProfileRequest request, CancellationToken cancellationToken)
        {
            var user = await _accountUserProvider.GetCurrentAsync(cancellationToken);
            var profile = await _teacherProfileRepo.FindByUserIdAsync(user.Id, cancellationToken);
            if (profile == null)
            {
                profile = TeacherProfile.Create(user.Id
                    , request.Bio
                    , request.Specialization
                    , request.OrganizationName);
                _teacherProfileRepo.Add(profile);
            }
            else
            {
                profile.Update(request.Bio, request.Specialization, request.OrganizationName);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private void QueueAvatarCleanup(int userId, string avatarUrl)
        {
            try
            {
                var publicId = _imageStorage.GetPublicId(avatarUrl);
                _avatarCleanupQueue.Enqueue(publicId);
            }
            catch (Exception exception)
            {
                _logger.LogWarning(exception, "Could not enqueue avatar cleanup for user {UserId}", userId);
            }
        }
    }
}
