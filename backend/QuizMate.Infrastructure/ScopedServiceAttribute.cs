namespace QuizMate.Infrastructure
{
    /// <summary>Opts an implementation into scoped registration by AddInfrastructure.</summary>
    [AttributeUsage(AttributeTargets.Class, Inherited = false)]
    internal sealed class ScopedServiceAttribute : Attribute
    {
        public ScopedServiceAttribute(Type serviceType)
        {
            ServiceType = serviceType;
        }

        public Type ServiceType { get; }
    }
}
