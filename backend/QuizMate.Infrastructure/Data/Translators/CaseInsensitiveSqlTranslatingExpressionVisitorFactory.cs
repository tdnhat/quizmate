using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Query.SqlExpressions;
using Npgsql.EntityFrameworkCore.PostgreSQL.Query;
using Npgsql.EntityFrameworkCore.PostgreSQL.Query.Internal;

namespace QuizMate.Infrastructure.Data.Translators
{
#pragma warning disable EF1001 // Intercepts string searches before the internal Npgsql visitor handles them.
    public sealed class CaseInsensitiveSqlTranslatingExpressionVisitorFactory
        : NpgsqlSqlTranslatingExpressionVisitorFactory
    {
        private readonly RelationalSqlTranslatingExpressionVisitorDependencies _dependencies;

        public CaseInsensitiveSqlTranslatingExpressionVisitorFactory(RelationalSqlTranslatingExpressionVisitorDependencies dependencies)
            : base(dependencies)
        {
            _dependencies = dependencies;
        }

        public override RelationalSqlTranslatingExpressionVisitor Create(
            QueryCompilationContext queryCompilationContext,
            QueryableMethodTranslatingExpressionVisitor queryableMethodTranslatingExpressionVisitor)
            => new CaseInsensitiveSqlTranslatingExpressionVisitor(
                _dependencies,
                queryCompilationContext,
                queryableMethodTranslatingExpressionVisitor);

        private sealed class CaseInsensitiveSqlTranslatingExpressionVisitor(
            RelationalSqlTranslatingExpressionVisitorDependencies dependencies,
            QueryCompilationContext queryCompilationContext,
            QueryableMethodTranslatingExpressionVisitor queryableMethodTranslatingExpressionVisitor)
            : NpgsqlSqlTranslatingExpressionVisitor(
                dependencies,
                queryCompilationContext,
                queryableMethodTranslatingExpressionVisitor)
        {
            private readonly CaseInsensitiveMethodCallTranslator _translator =
                new((NpgsqlSqlExpressionFactory)dependencies.SqlExpressionFactory);

            protected override Expression VisitMethodCall(MethodCallExpression methodCallExpression)
            {
                if (methodCallExpression.Object is { Type: var objectType }
                    && objectType == typeof(string)
                    && methodCallExpression.Arguments.Count == 1
                    && _translator.CanTranslate(methodCallExpression.Method)
                    && Visit(methodCallExpression.Object) is SqlExpression instance
                    && Visit(methodCallExpression.Arguments[0]) is SqlExpression argument
                    && _translator.Translate(instance, methodCallExpression.Method, argument) is { } translated)
                {
                    return translated;
                }

                return base.VisitMethodCall(methodCallExpression);
            }
        }
    }
#pragma warning restore EF1001
}
