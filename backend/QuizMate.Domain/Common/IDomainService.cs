namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Marks a domain service interface: domain behaviour that spans aggregates or reaches outside the domain
    /// (such as pushing realtime messages). The implementation lives in QuizMate.Application and is registered as scoped.
    /// </summary>
    public interface IDomainService
    {
    }
}
