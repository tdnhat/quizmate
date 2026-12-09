using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Results.Queries.Results
{
    /// <summary>
    /// Result reads. A user reads their own results and an admin reads every result. Another user's result is
    /// forbidden rather than not found: the API contract keeps that distinction.
    /// </summary>
    internal sealed class ResultQueryService : IResultQueryService
    {
        private readonly IResultRepository _resultRepository;
        private readonly ICurrentUser _currentUser;

        public ResultQueryService(IResultRepository resultRepository
            , ICurrentUser currentUser)
        {
            _resultRepository = resultRepository;
            _currentUser = currentUser;
        }

        public Task<List<ResultResponse>> ListAllAsync(CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can list every result.");
            }

            return _resultRepository.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Select(ResultResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public Task<List<ResultResponse>> ListMineAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return _resultRepository.GetQuery(result => result.AppUserId == userId)
                .AsNoTracking()
                .AsSplitQuery()
                .Select(ResultResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var query = _resultRepository.GetQuery(result => result.Id == id)
                .AsNoTracking()
                .AsSplitQuery();
            if (!_currentUser.IsAdmin)
            {
                query = query.Where(result => result.AppUserId == callerId);
            }

            var response = await query.Select(ResultResponse.GetSelection()).FirstOrDefaultAsync(cancellationToken);
            if (response != null)
            {
                return response;
            }

            if (!_currentUser.IsAdmin && await _resultRepository.AnyAsync(result => result.Id == id, cancellationToken))
            {
                throw new ForbiddenException("You can only read your own results.");
            }
            throw NotFoundException.For(nameof(Result), id);
        }
    }
}
