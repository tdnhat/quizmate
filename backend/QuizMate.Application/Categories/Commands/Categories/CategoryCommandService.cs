using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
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

        public CategoryCommandService(ICategoryRepository categoryRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizRepository quizRepository)
        {
            _categoryRepository = categoryRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizRepository = quizRepository;
        }

        public async Task<CategoryResponse> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            var category = Category.Create(request.Name
                , request.Description
                , request.Image
                , request.ColorPreset
                , request.ParentCategoryId
                , request.Icon
                , request.DisplayOrder);

            if (request.ParentCategoryId.HasValue)
            {
                var parent = await _categoryRepository.FindByIdAsync(request.ParentCategoryId.Value, cancellationToken)
                    ?? throw new NotFoundException("Parent category not found.");
                category.EnsureValidParent(parent);
            }

            await EnsureSlugIsFreeAsync(category, cancellationToken);
            _categoryRepository.Add(category);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetResponseAsync(category.Id, cancellationToken);
        }

        public async Task<CategoryResponse> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            if (request.ParentCategoryId.HasValue)
            {
                if (await _categoryRepository.AnyAsync(child => child.ParentCategoryId == id, cancellationToken))
                {
                    throw new BadRequestException("A category that already has subcategories cannot become a subcategory.");
                }

                var parent = await _categoryRepository.FindByIdAsync(request.ParentCategoryId.Value, cancellationToken)
                    ?? throw new NotFoundException("Parent category not found.");
                category.EnsureValidParent(parent);
            }

            category.Update(request.Name
                , request.Description
                , request.Image
                , request.ColorPreset
                , request.ParentCategoryId
                , request.Icon
                , request.DisplayOrder);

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

        public async Task<CategoryResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            category.ToggleActive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return await GetResponseAsync(id, cancellationToken);
        }

        public async Task ReorderAsync(ReorderCategoriesRequest request, CancellationToken cancellationToken)
        {
            EnsureAdmin();
            if (request.Items.Count == 0)
            {
                return;
            }

            var categoryIds = request.Items.Select(item => item.CategoryId).Distinct().ToList();
            var categories = await _categoryRepository.GetListAsync(category => categoryIds.Contains(category.Id), cancellationToken);
            if (categories.Count != categoryIds.Count)
            {
                throw new NotFoundException("Category not found.");
            }

            var byId = categories.ToDictionary(category => category.Id);
            foreach (var item in request.Items)
            {
                byId[item.CategoryId].UpdateDisplayOrder(item.DisplayOrder);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        /// <summary>Deletes a category safely, reassigning its quizzes first when specified.</summary>
        public async Task DeleteAsync(int id, int? reassignToCategoryId, CancellationToken cancellationToken)
        {
            var category = await LoadForChangeAsync(id, cancellationToken);
            if (await _categoryRepository.AnyAsync(child => child.ParentCategoryId == id, cancellationToken))
            {
                throw new ConflictException("Cannot delete a category that has subcategories.");
            }

            var hasQuizzes = await _quizRepository.AnyAsync(quiz => quiz.CategoryId == id || quiz.DraftCategoryId == id
                , cancellationToken);
            if (!hasQuizzes)
            {
                _categoryRepository.Remove(category);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                return;
            }

            if (!reassignToCategoryId.HasValue)
            {
                throw new ConflictException("Category has quizzes. Provide reassignToCategoryId to move them before deleting.");
            }

            if (reassignToCategoryId.Value == id)
            {
                throw new BadRequestException("Cannot reassign quizzes to the category being deleted.");
            }

            var targetCategory = await _categoryRepository.FindByIdAsync(reassignToCategoryId.Value, cancellationToken);
            if (targetCategory == null || !targetCategory.IsActive)
            {
                throw new BadRequestException("Target category for reassignment was not found or is inactive.");
            }

            await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var trackedCategory = await _categoryRepository.FindByIdAsync(id, token)
                    ?? throw new NotFoundException("Category not found.");
                await _quizRepository.GetQuery(quiz => quiz.CategoryId == id)
                    .ExecuteUpdateAsync(setters => setters.SetProperty(quiz => quiz.CategoryId, reassignToCategoryId.Value), token);
                await _quizRepository.GetQuery(quiz => quiz.DraftCategoryId == id)
                    .ExecuteUpdateAsync(setters => setters.SetProperty(quiz => quiz.DraftCategoryId, reassignToCategoryId), token);
                _categoryRepository.Remove(trackedCategory);
                await _unitOfWork.SaveChangesAsync(token);
            }, cancellationToken: cancellationToken);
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
                .Select(CategoryResponse.GetSelection(includeDraftReferences: true))
                .SingleAsync(cancellationToken);
    }
}
