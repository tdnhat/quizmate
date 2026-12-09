namespace QuizMate.Domain.Account.Entities
{
    public partial class AppUser
    {
        public void SetCreatedAt(DateTime createdAt) => CreatedAt = createdAt;

        public bool HasDefaultAvatar => string.IsNullOrEmpty(AvatarUrl) || AvatarUrl.StartsWith(DefaultAvatarPrefix);

        public static AppUser Register(string userName, string email) => new()
        {
            UserName = userName, Email = email, DisplayName = userName, AvatarUrl = DefaultAvatarUrl(userName),
        };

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
    }
}
