using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Application.Leaderboards.Realtime;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards.Jobs
{
    public class UpdateQuizLeaderboardJob : BaseJob
    {
        private readonly IResultRepository resultRepo;
        private readonly ILeaderboardStore _leaderboardStore;
        private readonly IQuizLeaderboardManager _leaderboardManager;
        private readonly IQuizLeaderboardEntryProvider _entryProvider;
        private readonly IQuizLeaderboardRealtimePusher _realtimePusher;
        private readonly ILogger<UpdateQuizLeaderboardJob> _logger;

        public UpdateQuizLeaderboardJob(IResultRepository resultRepo
            , ILeaderboardStore leaderboardStore
            , IQuizLeaderboardManager leaderboardManager
            , IQuizLeaderboardEntryProvider entryProvider
            , IQuizLeaderboardRealtimePusher realtimePusher
            , ILogger<UpdateQuizLeaderboardJob> logger)
        {
            _resultRepo = resultRepo;
            _leaderboardStore = leaderboardStore;
            _leaderboardManager = leaderboardManager;
            _entryProvider = entryProvider;
            _realtimePusher = realtimePusher;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(int quizId, int userId, CancellationToken cancellationToken)
        {
            try
            {
                var best = await _resultRepo.GetBestAsync(quizId, userId, cancellationToken);
                if (best == null)
                {
                    return;
                }

                var score = LeaderboardRanking.ComputeScore(best);
                IReadOnlyList<LeaderboardScoreEntry> previousTop;

                if (await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
                {
                    previousTop = await _leaderboardStore.GetTopAsync(quizId
                        , QuizLeaderboardDefaults.BroadcastTopCount
                        , cancellationToken);

                    if (!await _leaderboardStore.AddIfBetterAsync(quizId, userId, score, cancellationToken))
                    {
                        return;
                    }
                }
                else
                {
                    previousTop = Array.Empty<LeaderboardScoreEntry>();

                    // Wait for a concurrent rebuild instead of writing a lone score into a missing key,
                    // which a lock holder running onlyIfMissing would then treat as already populated.
                    await _leaderboardManager.EnsurePopulatedAsync(quizId, cancellationToken);
                    await _leaderboardStore.AddIfBetterAsync(quizId, userId, score, cancellationToken);
                }

                var currentTop = await _leaderboardStore.GetTopAsync(quizId
                    , QuizLeaderboardDefaults.BroadcastTopCount
                    , cancellationToken);
                if (currentTop.Count == 0 || previousTop.SequenceEqual(currentTop))
                {
                    return;
                }

                var entries = await _entryProvider.ListRankedAsync(quizId, currentTop, cancellationToken);
                if (entries.Count == 0)
                {
                    return;
                }

                var totalRankedUsers = await _leaderboardStore.GetTotalCountAsync(quizId, cancellationToken);
                await _realtimePusher.PushLeaderboardUpdatedAsync(quizId
                    , entries
                    , totalRankedUsers
                    , cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex
                    , "Background job {JobName} failed for quiz {QuizId} and user {UserId}"
                    , nameof(UpdateQuizLeaderboardJob)
                    , quizId
                    , userId);
                throw;
            }
        }
    }
}
