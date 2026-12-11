using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Account.Entities
{
    public partial class AppUser
    {
        public void SetCreatedAt(DateTime createdAt) => CreatedAt = createdAt;

        public bool HasDefaultAvatar => string.IsNullOrEmpty(AvatarUrl) || AvatarUrl.StartsWith(DefaultAvatarPrefix);

        public static AppUser Register(string userName, string email) =>
            Register(userName, email, PersonaType.Student, null);

        public static AppUser Register(string userName
            , string email
            , PersonaType defaultPersona
            , string? preferredLocale = null) => new()
        {
            UserName = userName,
            Email = email,
            DisplayName = userName,
            AvatarUrl = DefaultAvatarUrl(userName),
            DefaultPersona = defaultPersona,
            IsManagedChild = false,
            PreferredLocale = NormalizeLocale(preferredLocale),
        };

        public static AppUser CreateManagedChild(string userName
            , string displayName
            , string? preferredLocale = null)
        {
            var normalizedUserName = userName?.Trim() ?? string.Empty;
            if (normalizedUserName.Length < 3)
            {
                throw new BadRequestException("Child username must be at least 3 characters.");
            }

            var normalizedDisplayName = string.IsNullOrWhiteSpace(displayName)
                ? normalizedUserName
                : displayName.Trim();

            return new AppUser
            {
                UserName = normalizedUserName,
                Email = null,
                DisplayName = normalizedDisplayName,
                AvatarUrl = DefaultAvatarUrl(normalizedUserName),
                DefaultPersona = PersonaType.Student,
                IsManagedChild = true,
                PreferredLocale = NormalizeLocale(preferredLocale),
            };
        }

        public void SetDefaultPersona(PersonaType persona)
        {
            if (!Enum.IsDefined(persona))
            {
                throw new BadRequestException("Invalid persona.");
            }

            DefaultPersona = persona;
        }

        public void UpgradeManagedChild(string email)
        {
            if (!IsManagedChild)
            {
                throw new BadRequestException("This account is already an independent account.");
            }

            var normalizedEmail = email?.Trim() ?? string.Empty;
            if (string.IsNullOrEmpty(normalizedEmail))
            {
                throw new BadRequestException("A valid email address is required to upgrade the account.");
            }

            Email = normalizedEmail;
            EmailConfirmed = true;
            IsManagedChild = false;
        }

        public void UpdateProfile(string? displayName, string? email, string? userName, string? phoneNumber)
        {
            if (!string.IsNullOrWhiteSpace(userName) && userName != UserName)
            {
                if (!string.IsNullOrEmpty(AvatarUrl) && HasDefaultAvatar)
                {
                    AvatarUrl = $"{DefaultAvatarPrefix}/api/?name={Uri.EscapeDataString(userName)}";
                }

                UserName = userName;
            }

            if (!string.IsNullOrWhiteSpace(displayName))
            {
                DisplayName = displayName;
            }

            if (!string.IsNullOrWhiteSpace(email))
            {
                Email = email;
            }

            if (phoneNumber != null)
            {
                PhoneNumber = phoneNumber;
            }
        }

        public void SetUploadedAvatar(string avatarUrl) => AvatarUrl = avatarUrl;

        public void ResetAvatar() => AvatarUrl = DefaultAvatarUrl(UserName);

        private static string DefaultAvatarUrl(string? userName) => $"{DefaultAvatarPrefix}/api/?name={userName}";

        private static string NormalizeLocale(string? preferredLocale)
        {
            if (string.IsNullOrWhiteSpace(preferredLocale))
            {
                return "en-US";
            }

            var trimmed = preferredLocale.Trim();
            return trimmed.Length > PreferredLocaleMaxLength
                ? trimmed[..PreferredLocaleMaxLength]
                : trimmed;
        }
    }
}
