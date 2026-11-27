namespace TaskFlowWebApplication.Models
{
    public class TaskType
    {
        public int Id { get; set; }
        public int WorkspaceId { get; set; }
        public string Name { get; set; } = null!;
        public bool IsDefault { get; set; }
    }
}
