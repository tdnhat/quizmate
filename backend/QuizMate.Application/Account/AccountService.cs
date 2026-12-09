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
    internal sealed class AccountService(
        UserManager<AppUser> userManager,
        SignInManager<AppUser> signInManager,
        ITokenService tokenService,
        ICurrentUser currentUser,
        IImageStorage imageStorage,
        ILogger<AccountService> logger) : IFeatureService
    {
        private const string DefaultRole = "User";

        public async Task<NewUserDto> RegisterAsync(RegisterDto request)
        {
            if (await userManager.FindByEmailAsync(request.Email) != null)
            {
                throw new BadRequestException("Email is already registered");
            }

            var user = AppUser.Register(request.Username, request.Email);
            EnsureSucceeded(await userManager.CreateAsync(user, request.Password));
            EnsureSucceeded(await userManager.AddToRoleAsync(user, DefaultRole));

            return new NewUserDto
            {
                Username = user.UserName!,
                Email = user.Email!,
                Token = tokenService.CreateToken(user, [DefaultRole]),
            };
        }

        public async Task<UserDto> LoginAsync(LoginDto request)
        {
            var user = await userManager.FindByEmailAsync(request.Email);
            if (user == null || !(await signInManager.CheckPasswordSignInAsync(user, request.Password, false)).Succeeded)
            {
                throw new UnauthorizedAccessException("Invalid credentials");
            }
            return await ToUserDtoAsync(user);
        }

        public async Task<UserDto> GetCurrentAsync() => await ToUserDtoAsync(await LoadCurrentUserAsync());

        public async Task<UserDto> UpdateProfileAsync(UpdateProfileDto request)
        {
            var user = await LoadCurrentUserAsync();

            if (!string.IsNullOrWhiteSpace(request.UserName) && request.UserName != user.UserName &&
                await userManager.FindByNameAsync(request.UserName) != null)
            {
                throw new BadRequestException("Username is already taken");
            }
            if (!string.IsNullOrWhiteSpace(request.Email) && request.Email != user.Email &&
                await userManager.FindByEmailAsync(request.Email) != null)
            {
                throw new BadRequestException("Email is already registered");
            }

            user.UpdateProfile(request.DisplayName, request.Email, request.UserName, request.PhoneNumber);
            EnsureSucceeded(await userManager.UpdateAsync(user));
            return await ToUserDtoAsync(user);
        }

        public async Task<UserDto> ChangePasswordAsync(ChangePasswordDto request)
        {
            var user = await LoadCurrentUserAsync();
            if (!await userManager.CheckPasswordAsync(user, request.CurrentPassword))
            {
                throw new BadRequestException("Current password is incorrect");
            }

            EnsureSucceeded(await userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword));
            return await ToUserDtoAsync(user);
        }

        /// <summary>Stores the new avatar, then replaces the user's previous uploaded avatar.</summary>
        public async Task<AvatarResponseDto> UploadAvatarAsync(IFormFile? file, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }

            await ValidateAvatarImageAsync(file, cancellationToken);

            string avatarUrl;
            try
            {
                avatarUrl = await imageStorage.UploadUserAvatarAsync(file);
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
                    await imageStorage.DestroyAvatarAsync(PublicIdOf(user.AvatarUrl));
                }
                catch (Exception ex)
                {
                    logger.LogWarning(ex, "Could not delete the previous avatar of user {UserId}", user.Id);
                }
            }

            user.SetUploadedAvatar(avatarUrl);
            EnsureSucceeded(await userManager.UpdateAsync(user));
            return new AvatarResponseDto { AvatarUrl = avatarUrl };
        }

        /// <summary>Deletes the uploaded avatar and goes back to the generated one.</summary>
        public async Task<AvatarResponseDto> DestroyAvatarAsync()
        {
            var user = await LoadCurrentUserAsync();
            if (user.HasDefaultAvatar)
            {
                throw new BadRequestException("No custom avatar to delete");
            }

            await imageStorage.DestroyAvatarAsync(PublicIdOf(user.AvatarUrl));
            user.ResetAvatar();
            EnsureSucceeded(await userManager.UpdateAsync(user));
            return new AvatarResponseDto { AvatarUrl = user.AvatarUrl };
        }

        private static async Task ValidateAvatarImageAsync(IFormFile file, CancellationToken cancellationToken)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            var header = new byte[16];
            await using var stream = file.OpenReadStream();
            var read = await stream.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, cancellationToken: cancellationToken);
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
            await userManager.FindByIdAsync(currentUser.Id.ToString(System.Globalization.CultureInfo.InvariantCulture))
                ?? throw new UnauthorizedAccessException("The user no longer exists.");

        /// <summary>The profile with a fresh token. The role is the user's first role.</summary>
        private async Task<UserDto> ToUserDtoAsync(AppUser user)
        {
            var roles = await userManager.GetRolesAsync(user);
            return user.ToUserDto(tokenService.CreateToken(user, roles), roles.FirstOrDefault() ?? DefaultRole);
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
