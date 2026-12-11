using QuizMate.Domain.Constants;

namespace QuizMate.Application.Account
{
    internal static class AccountRoleExtensions
    {
        public static string ResolvePrimaryRole(this ICollection<string> roles)
        {
            if (roles.Contains(RoleNames.Admin, StringComparer.OrdinalIgnoreCase))
            {
                return RoleNames.Admin;
            }

            if (roles.Contains(RoleNames.Teacher, StringComparer.OrdinalIgnoreCase))
            {
                return RoleNames.Teacher;
            }

            if (roles.Contains(RoleNames.Parent, StringComparer.OrdinalIgnoreCase))
            {
                return RoleNames.Parent;
            }

            if (roles.Contains(RoleNames.Student, StringComparer.OrdinalIgnoreCase))
            {
                return RoleNames.Student;
            }

            return roles.FirstOrDefault() ?? RoleNames.User;
        }
    }
}
