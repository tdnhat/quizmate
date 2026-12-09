namespace QuizMate.Infrastructure.Data.Configurations
{
    /// <summary>Check constraint SQL for an enum stored by name, so the constraint always lists the enum's members.</summary>
    internal static class EnumCheckConstraint
    {
        /// <summary><c>"Column" IN ('A', 'B')</c> for every member of <typeparamref name="TEnum"/>.</summary>
        public static string In<TEnum>(string column) where TEnum : struct, Enum =>
            $"\"{column}\" IN ({string.Join(", ", Enum.GetNames<TEnum>().Select(name => $"'{name}'"))})";
    }
}
