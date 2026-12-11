using System.Collections.Concurrent;
using System.Reflection;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Helpers
{
    public static class EnumExtensions
    {
        private static readonly ConcurrentDictionary<Enum, string> Values = new();

        public static string ToValue(this Enum value) => Values.GetOrAdd(value, member =>
        {
            var name = member.ToString();
            return member.GetType().GetField(name)?.GetCustomAttribute<StringValueAttribute>()?.Value ?? name;
        });
    }
}
