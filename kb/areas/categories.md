---
kind: area
area: categories
route_prefix: api/categories
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Categories/Commands/Categories/CategoryCommandService.cs
owner: backend team
status: current
updated: 2026-12-10
---

## Owns

Quiz category taxonomy, slug lookups, featured/popular/recently-added listings, and admin CRUD/reordering under `CategoryController` (`backend/QuizMate.Api/Controllers/CategoryController.cs`).

## Layout and features

- **Domain:** `backend/QuizMate.Domain/Categories/Entities/Category.cs`, `Category.Partial.cs`, `ICategoryRepository.cs`, and `CategoryListing` enum in `backend/QuizMate.Domain/Enums/CategoryEnums.cs`.
- **Application:** `backend/QuizMate.Application/Categories/Commands/Categories/` and `backend/QuizMate.Application/Categories/Queries/Categories/`.
- **Contracts:** `backend/QuizMate.Contracts/Categories/{Requests,Responses}/` (`CreateCategoryRequest`, `UpdateCategoryRequest`, `ListCategoriesRequest`, `ReorderCategoriesRequest`, `CategoryResponse`, `ToggleActiveCategoryResponse`).

## Persistence

Stored in `Categories` (`ApplicationDbContext`) configured by `backend/QuizMate.Infrastructure/Data/Configurations/Categories/CategoryConfiguration.cs`, backed by `CategoryRepository` (`backend/QuizMate.Infrastructure/Repositories/Categories/CategoryRepository.cs`).

- `ux_categories_slug` enforces unique category slugs (`409 Conflict`).
- `Category.QuizCount` was removed as a stored column; `CategoryResponse.GetSelection()` computes active/published quiz counts in SQL.
- Self-referencing hierarchy (`ParentCategoryId` -> `ParentCategory` / `SubCategories`) uses `ix_categories_parent_display_order`.

## Jobs and realtime

Deleting a category whose quizzes are removed schedules retired thumbnail cleanup through `IQuizImageCleanupService` / `OnDeleteQuizThumbnailJob` after commit. No SignalR pushes.

## Permissions

- Public reads (`GetAllCategories`, `GetCategoryById`, `GetCategoryBySlug`, `GetFeaturedCategories`, `GetPopularCategories`, `GetRecentlyAddedCategories`) are anonymous.
- Management (`management`, `create`, `update`, `delete`, `toggle-featured`, `toggle-active`, `display-order`) requires `[Authorize(Roles = RoleNames.Admin)]`.

## Run and test

- Integration suite: `backend/QuizMate.IntegrationTests/Tests/CategoryTests.cs` (`dotnet test backend/QuizMate.IntegrationTests --filter CategoryTests`).

## Hazards

- Deleting a category with quizzes can reassign quizzes when `reassignToCategoryId` is provided or delete its quizzes cleanly in one transaction; guard against deleting a parent/referenced category without handling quizzes.
- `Category.Update` trims names and rejects empty slugs (names without letters or digits) with `BadRequestException`.

## Read next

- [Query endpoint pattern](../patterns/query-endpoint.md)
- [Entity and repository pattern](../patterns/entity-and-repository.md)
