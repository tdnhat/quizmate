using QuizMate.Domain.Constants;

namespace QuizMate.Application.Account
{
    internal static class AccountRoleExtensions
    {
        public static string ResolvePrimaryRole(this ICollection<string> roles) =>
            roles.Contains(RoleNames.Admin, StringComparer.OrdinalIgnoreCase)
                ? RoleNames.Admin
                : roles.FirstOrDefault() ?? RoleNames.User;
    }
}
