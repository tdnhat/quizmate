using Microsoft.AspNetCore.Identity;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Account
{
    internal static class IdentityResultExtensions
    {
        public static void EnsureSucceeded(this IdentityResult result)
        {
            if (result.Succeeded)
            {
                return;
            }

            var errors = result.Errors.ToList();
            if (errors.Any(error => error.Code == nameof(IdentityErrorDescriber.DuplicateEmail)))
            {
                throw AccountConflictException.DuplicateEmail();
            }

            if (errors.Any(error => error.Code == nameof(IdentityErrorDescriber.DuplicateUserName)))
            {
                throw AccountConflictException.DuplicateUserName();
            }

            throw new BadRequestException(string.Join(" ", errors.Select(error => error.Description)));
        }
    }
}
