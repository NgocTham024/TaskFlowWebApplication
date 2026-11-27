using System.ComponentModel.DataAnnotations;

namespace TaskFlowWebApplication.DTOs
{
    public class UpdateProfileDTO
    {
        [MaxLength(50, ErrorMessage = "Username tối đa 50 ký tự")]
        public string? Username { get; set; }
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string? Email { get; set; }
        public string? Phone { get; set; }
        [MaxLength(100, ErrorMessage = "Họ tên tối đa 100 ký tự")]
        public string? FullName { get; set; }
    }
}
