namespace QuizMate.Application.Abstractions.Jobs
{
    [AttributeUsage(AttributeTargets.Class, Inherited = false)]
    public sealed class RecurringJobAttribute : Attribute
    {
        public RecurringJobAttribute(string id, string cron)
        {
            Id = id;
            Cron = cron;
        }

        public RecurringJobAttribute(string id, int intervalMinutes)
            : this(id, FormattableString.Invariant($"*/{intervalMinutes} * * * *"))
        {
        }

        public string Id { get; }
        public string Cron { get; }
    }
}
