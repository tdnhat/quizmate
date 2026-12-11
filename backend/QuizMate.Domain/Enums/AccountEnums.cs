namespace QuizMate.Domain.Enums
{
    public enum PersonaType
    {
        Student = 0,
        Teacher = 1,
        Parent = 2,
        Admin = 3,
    }

    public enum ParentStudentLinkType
    {
        Invited = 0,
        ManagedChild = 1,
    }

    public enum ParentStudentLinkStatus
    {
        Pending = 0,
        Active = 1,
        Revoked = 2,
    }
}
