namespace QuizMate.Infrastructure
{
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
