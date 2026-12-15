using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Repositories
{
    public interface IParentWeeklyDigestRepository : IRepository<ParentWeeklyDigest>
    {
        Task<ParentWeeklyDigest?> FindByIdAsync(int id, CancellationToken cancellationToken);

        /// <summary>The (parent, student) pairs among <paramref name="parentIds"/> that already have a digest for the week.</summary>
        Task<HashSet<(int ParentId, int StudentId)>> GetExistingPairsForWeekAsync(DateTime weekStartUtc
            , IReadOnlyCollection<int> parentIds
            , CancellationToken cancellationToken);

        /// <summary>
        /// The week's digests for these parents and students that show some activity and have no delivery attempt yet.
        /// The caller keeps the pairs it asked about.
        /// </summary>
        Task<List<(int Id, int ParentId, int StudentId)>> GetUndeliveredWithActivityAsync(DateTime weekStartUtc
            , IReadOnlyCollection<int> parentIds
            , IReadOnlyCollection<int> studentIds
            , CancellationToken cancellationToken);
    }
}
