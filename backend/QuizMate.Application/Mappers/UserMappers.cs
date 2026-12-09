using QuizMate.Contracts.Account;
using QuizMate.Domain.Entities;

namespace QuizMate.Application.Mappers
{
    public static class UserMappers
    {
        public static UserResponse ToUserResponse(this AppUser user, string token, string role)
        {
            return new UserResponse
            {
                Id = user.Id,
                Email = user.Email,
                UserName = user.UserName,
                DisplayName = user.DisplayName,
                AvatarUrl = user.AvatarUrl,
                PhoneNumber = user.PhoneNumber,
                Role = role,
                CreatedAt = user.CreatedAt,
                Token = token
            };
        }
    }
}
