namespace QuizMate.Domain.Common
{
    /// <summary>The string an enum member is sent as, read with <see cref="Helpers.EnumExtensions.ToValue"/>.</summary>
    [AttributeUsage(AttributeTargets.Field)]
    public sealed class StringValueAttribute : Attribute
    {
        public StringValueAttribute(string value)
        {
            Value = value;
        }

        public string Value { get; }
    }
}
