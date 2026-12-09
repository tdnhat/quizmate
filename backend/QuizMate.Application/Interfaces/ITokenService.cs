using QuizMate.Domain.Account.Entities;

namespace QuizMate.Application.Interfaces
{
    public interface ITokenService
    {
        string CreateToken(AppUser user, IEnumerable<string> roles);
    }
}
