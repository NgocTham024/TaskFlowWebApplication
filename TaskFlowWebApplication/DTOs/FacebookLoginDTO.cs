using System.ComponentModel.DataAnnotations;

namespace TaskFlowWebApplication.DTOs
{
    public class FacebookLoginDTO
    {
        [Required]
        [StringLength(4096)]
        public string AccessToken { get; set; } = string.Empty;
    }
}
