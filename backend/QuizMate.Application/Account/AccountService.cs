using Microsoft.AspNetCore.Identity;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Mappers;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Account.Register;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account
{
    /// <summary>Registration, sign-in and the current user's profile, on top of ASP.NET Core Identity.</summary>
    internal sealed class AccountService : IAccountService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly SignInManager<AppUser> _signInManager;
        private readonly ITokenService _tokenService;
        private readonly ICurrentUser _currentUser;
        private readonly IImageStorage _imageStorage;
        private readonly ILogger<AccountService> _logger;

        private const string DefaultRole = "User";

        public AccountService(UserManager<AppUser> userManager
            , SignInManager<AppUser> signInManager
            , ITokenService tokenService
            , ICurrentUser currentUser
            , IImageStorage imageStorage
            , ILogger<AccountService> logger)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _tokenService = tokenService;
            _currentUser = currentUser;
            _imageStorage = imageStorage;
            _logger = logger;
        }

        public async Task<RegisterResponse> RegisterAsync(RegisterDto request, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (await _userManager.FindByEmailAsync(request.Email) != null)
            {
                throw new BadRequestException("Email is already registered");
            }

            var user = AppUser.Register(request.Username, request.Email);
            EnsureSucceeded(await _userManager.CreateAsync(user, request.Password));
            EnsureSucceeded(await _userManager.AddToRoleAsync(user, DefaultRole));

            return new RegisterResponse
            {
                Username = user.UserName!,
                Email = user.Email!,
                Token = _tokenService.CreateToken(user, [DefaultRole]),
            };
        }

        public async Task<UserResponse> LoginAsync(LoginDto request, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null || !(await _signInManager.CheckPasswordSignInAsync(user, request.Password, false)).Succeeded)
            {
                throw new UnauthorizedAccessException("Invalid credentials");
            }
            return await ToUserResponseAsync(user);
        }

        public async Task<UserResponse> GetCurrentAsync(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return await ToUserResponseAsync(await LoadCurrentUserAsync());
        }

        public async Task<UserResponse> UpdateProfileAsync(UpdateProfileDto request, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = await LoadCurrentUserAsync();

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
            return await ToUserResponseAsync(user);
        }

        public async Task<UserResponse> ChangePasswordAsync(ChangePasswordDto request, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = await LoadCurrentUserAsync();
            if (!await _userManager.CheckPasswordAsync(user, request.CurrentPassword))
            {
                throw new BadRequestException("Current password is incorrect");
            }

            EnsureSucceeded(await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword));
            return await ToUserResponseAsync(user);
        }

        /// <summary>Stores the new avatar, then replaces the user's previous uploaded avatar.</summary>
        public async Task<AvatarResponse> UploadAvatarAsync(FileUpload? file, CancellationToken cancellationToken = default)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }

            await ValidateAvatarImageAsync(file, cancellationToken);

            string avatarUrl;
            try
            {
                avatarUrl = await _imageStorage.UploadUserAvatarAsync(file, cancellationToken);
            }
            catch (ArgumentException ex)
            {
                throw new BadRequestException(ex.Message);
            }

            var user = await LoadCurrentUserAsync();
            if (!user.HasDefaultAvatar)
            {
                try
                {
                    await _imageStorage.DestroyAvatarAsync(PublicIdOf(user.AvatarUrl), cancellationToken);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Could not delete the previous avatar of user {UserId}", user.Id);
                }
            }

            user.SetUploadedAvatar(avatarUrl);
            EnsureSucceeded(await _userManager.UpdateAsync(user));
            return new AvatarResponse { AvatarUrl = avatarUrl };
        }

        /// <summary>Deletes the uploaded avatar and goes back to the generated one.</summary>
        public async Task<AvatarResponse> DestroyAvatarAsync(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var user = await LoadCurrentUserAsync();
            if (user.HasDefaultAvatar)
            {
                throw new BadRequestException("No custom avatar to delete");
            }

            await _imageStorage.DestroyAvatarAsync(PublicIdOf(user.AvatarUrl), cancellationToken);
            user.ResetAvatar();
            EnsureSucceeded(await _userManager.UpdateAsync(user));
            return new AvatarResponse { AvatarUrl = user.AvatarUrl };
        }

        private static async Task ValidateAvatarImageAsync(FileUpload file, CancellationToken cancellationToken)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            var header = new byte[16];
            var read = await file.Content.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, cancellationToken: cancellationToken);
            if (file.Content.CanSeek)
            {
                file.Content.Position = 0;
            }
            if (read != header.Length || !MatchesImageFormat(header, extension))
            {
                throw new BadRequestException("Avatar must be a JPG, PNG, GIF, or WebP image with a matching file extension.");
            }
        }

        private static bool MatchesImageFormat(ReadOnlySpan<byte> header, string extension) => extension switch
        {
            ".jpg" or ".jpeg" => header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
            ".png" => header.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13 })
                && header[12..].SequenceEqual("IHDR"u8),
            ".gif" => header.StartsWith("GIF87a"u8) || header.StartsWith("GIF89a"u8),
            ".webp" => header.StartsWith("RIFF"u8) && header[8..12].SequenceEqual("WEBP"u8)
                && (header[12..].SequenceEqual("VP8 "u8) || header[12..].SequenceEqual("VP8L"u8) || header[12..].SequenceEqual("VP8X"u8)),
            _ => false,
        };

        private async Task<AppUser> LoadCurrentUserAsync() =>
            await _userManager.FindByIdAsync(_currentUser.Id.ToString(System.Globalization.CultureInfo.InvariantCulture))
                ?? throw new UnauthorizedAccessException("The user no longer exists.");

        /// <summary>The profile with a fresh token. The role is the user's first role.</summary>
        private async Task<UserResponse> ToUserResponseAsync(AppUser user)
        {
            var roles = await _userManager.GetRolesAsync(user);
            return user.ToUserResponse(_tokenService.CreateToken(user, roles), roles.FirstOrDefault() ?? DefaultRole);
        }

        private static string PublicIdOf(string imageUrl) => imageUrl.Split('/').Last().Split('.')[0];

        private static void EnsureSucceeded(IdentityResult result)
        {
            if (!result.Succeeded)
            {
                throw new BadRequestException(string.Join(" ", result.Errors.Select(e => e.Description)));
            }
        }
    }
}
