using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Categories.Commands.Categories
{
    /// <summary>Category writes. Every change requires an admin.</summary>
    internal sealed class CategoryCommandService : ICategoryCommandService
    {
        private readonly ICategoryRepository _categoryRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizImageCleanupService _imageCleanup;

        public CategoryCommandService(ICategoryRepository categoryRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizRepository quizRepository
            , IQuizImageCleanupService imageCleanup)
        {
            _categoryRepository = categoryRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizRepository = quizRepository;
            _imageCleanup = imageCleanup;
        }

        public async Task<CategoryResponse> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var category = Category.Create(request.Name, request.Description, request.Image, request.ColorPreset);
            await EnsureSlugIsFreeAsync(category, cancellationToken);
            _categoryRepository.Add(category);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetResponseAsync(category.Id, cancellationToken);
        }

        public async Task<CategoryResponse> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.Update(request.Name, request.Description, request.Image, request.ColorPreset);
            await EnsureSlugIsFreeAsync(category, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetResponseAsync(id, cancellationToken);
        }

        public async Task<CategoryResponse> ToggleFeaturedAsync(int id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.ToggleFeatured();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetResponseAsync(id, cancellationToken);
        }

        /// <summary>Cascades to the category’s quizzes and cleans up their retired images after commit.</summary>
        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            var imageUrls = await _quizRepository.GetQuery(quiz => quiz.CategoryId == id)
                .SelectImageUrls()
                .ToListAsync(cancellationToken);

            _categoryRepository.Remove(category);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _imageCleanup.DeleteUnusedAsync(imageUrls, cancellationToken);
        }

        private async Task<Category> LoadForChangeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            return await _categoryRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Category not found.");
        }

        private async Task EnsureSlugIsFreeAsync(Category category, CancellationToken cancellationToken)
        {
            int? exceptCategoryId = category.Id == 0 ? null : category.Id;
            if (await _categoryRepository.SlugExistsAsync(category.Slug, exceptCategoryId, cancellationToken))
            {
                throw new ConflictException($"A category with the slug '{category.Slug}' already exists.");
            }
        }

        private void EnsureAdmin()
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can change categories.");
            }
        }

        private Task<CategoryResponse> GetResponseAsync(int id, CancellationToken cancellationToken) =>
            _categoryRepository.GetQuery(category => category.Id == id)
                .AsNoTracking()
                .Select(CategoryResponse.GetSelection())
                .SingleAsync(cancellationToken);
    }
}
