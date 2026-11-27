using System.ComponentModel.DataAnnotations;

namespace TaskFlowWebApplication.DTOs
{
    public class GoogleCodeLoginDTO
    {
        [Required]
        [StringLength(4096)]
        public string Code { get; set; } = string.Empty;
    }
}
