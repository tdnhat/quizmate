namespace QuizMate.Infrastructure.Data.Configurations
{
    internal static class EnumCheckConstraint
    {
        public static string In<TEnum>(string column) where TEnum : struct, Enum =>
            $"\"{column}\" IN ({string.Join(", ", Enum.GetNames<TEnum>().Select(name => $"'{name}'"))})";
    }
}
