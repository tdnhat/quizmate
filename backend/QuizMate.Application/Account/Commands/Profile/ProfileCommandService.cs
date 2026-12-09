using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Account.Jobs;
using QuizMate.Application.Common;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account.Commands.Profile
{
    /// <summary>
    /// Changes to the current user's profile, password and avatar. <see cref="UserManager{TUser}"/> takes no
    /// cancellation token, so <see cref="LoadCurrentUserAsync"/> checks it before loading the user.
    /// </summary>
    internal sealed class ProfileCommandService : IProfileCommandService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ITokenService _tokenService;
        private readonly ICurrentUser _currentUser;
        private readonly IImageStorage _imageStorage;
        private readonly ILogger<ProfileCommandService> _logger;
        private readonly OnDeleteAvatarImageJob _onDeleteAvatarImageJob;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public ProfileCommandService(UserManager<AppUser> userManager
            , ITokenService tokenService
            , ICurrentUser currentUser
            , IImageStorage imageStorage
            , ILogger<ProfileCommandService> logger
            , OnDeleteAvatarImageJob onDeleteAvatarImageJob
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _userManager = userManager;
            _tokenService = tokenService;
            _currentUser = currentUser;
            _imageStorage = imageStorage;
            _logger = logger;
            _onDeleteAvatarImageJob = onDeleteAvatarImageJob;
            _backgroundJobManager = backgroundJobManager;
        }

        public async Task<UserResponse> UpdateAsync(UpdateProfileRequest request, CancellationToken cancellationToken)
        {
            var user = await LoadCurrentUserAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(request.UserName) && request.UserName != user.UserName &&
                await _userManager.FindByNameAsync(request.UserName) != null)
            {
                throw new BadRequestException("Username is already taken");
            }
            if (!string.IsNullOrWhiteSpace(request.Email) && request.Email != user.Email &&
                await _userManager.FindByEmailAsync(request.Email) != null)
            {
                throw new BadRequestException("Email is already registered");
            }

            user.UpdateProfile(request.DisplayName, request.Email, request.UserName, request.PhoneNumber);
            EnsureSucceeded(await _userManager.UpdateAsync(user));
            return await ToUserResponseAsync(user, cancellationToken);
        }

        public async Task<UserResponse> ChangePasswordAsync(ChangePasswordRequest request, CancellationToken cancellationToken)
        {
            var user = await LoadCurrentUserAsync(cancellationToken);
            if (!await _userManager.CheckPasswordAsync(user, request.CurrentPassword))
            {
                throw new BadRequestException("Current password is incorrect");
            }

            EnsureSucceeded(await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword));
            return await ToUserResponseAsync(user, cancellationToken);
        }

        /// <summary>Stores the new avatar, then replaces the user's previous uploaded avatar.</summary>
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

            var user = await LoadCurrentUserAsync(cancellationToken);
            var previousAvatarUrl = user.HasDefaultAvatar ? null : user.AvatarUrl;

            string avatarUrl;
            try
            {
                avatarUrl = await _imageStorage.UploadUserAvatarAsync(file, cancellationToken);
            }
            catch (ArgumentException ex)
            {
                throw new BadRequestException(ex.Message);
            }

            user.SetUploadedAvatar(avatarUrl);
            var update = await _userManager.UpdateAsync(user);
            if (!update.Succeeded && previousAvatarUrl != avatarUrl)
            {
                await DeleteAvatarImageAsync(user.Id, avatarUrl, cancellationToken);
            }

            EnsureSucceeded(update);
            if (previousAvatarUrl != null && previousAvatarUrl != avatarUrl)
            {
                await DeleteAvatarImageAsync(user.Id, previousAvatarUrl, cancellationToken);
            }

            return new AvatarResponse { AvatarUrl = avatarUrl };
        }

        /// <summary>Deletes the uploaded avatar and goes back to the generated one.</summary>
        public async Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken)
        {
            var user = await LoadCurrentUserAsync(cancellationToken);
            if (user.HasDefaultAvatar)
            {
                throw new BadRequestException("No custom avatar to delete");
            }

            var previousAvatarUrl = user.AvatarUrl;
            user.ResetAvatar();
            EnsureSucceeded(await _userManager.UpdateAsync(user));
            await DeleteAvatarImageAsync(user.Id, previousAvatarUrl, cancellationToken);
            return new AvatarResponse { AvatarUrl = user.AvatarUrl };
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

        private async Task<AppUser> LoadCurrentUserAsync(CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return await _userManager.FindByIdAsync(_currentUser.Id.ToString(CultureInfo.InvariantCulture))
                ?? throw new UnauthorizedException("The user no longer exists.");
        }

        /// <summary>The user's saved profile with a fresh token. The role is the user's first role.</summary>
        private async Task<UserResponse> ToUserResponseAsync(AppUser user, CancellationToken cancellationToken)
        {
            var roles = await _userManager.GetRolesAsync(user);
            var token = _tokenService.CreateToken(user, roles);
            return await _userManager.Users
                .Where(candidate => candidate.Id == user.Id)
                .Select(UserResponse.GetSelection(token, roles.FirstOrDefault() ?? AppUser.DefaultRole))
                .SingleAsync(cancellationToken);
        }

        private static void EnsureSucceeded(IdentityResult result)
        {
            if (!result.Succeeded)
            {
                throw new BadRequestException(string.Join(" ", result.Errors.Select(e => e.Description)));
            }
        }
    }
}
