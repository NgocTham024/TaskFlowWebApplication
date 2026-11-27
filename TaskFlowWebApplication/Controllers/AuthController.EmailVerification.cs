using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text.Encodings.Web;
using TaskFlowWebApplication.DTOs;
using TaskFlowWebApplication.Models;

namespace TaskFlowWebApplication.Controller
{
    public partial class AuthController
    {
        private async Task SendVerificationEmailAsync(User user)
        {
            var appUrl = _configuration["AppSettings:BaseUrl"];

            if (string.IsNullOrWhiteSpace(appUrl))
            {
                throw new InvalidOperationException("Chưa cấu hình AppSettings:BaseUrl.");
            }

            if (string.IsNullOrWhiteSpace(user.EmailVerificationToken)|| !user.EmailVerificationTokenExpires.HasValue)
            {
                throw new InvalidOperationException("Chưa có thông tin xác thực email.");
            }
            var encodedToken = Uri.EscapeDataString(user.EmailVerificationToken);
            var encodedEmail = Uri.EscapeDataString(user.Email);
            var verifyLink = appUrl.TrimEnd('/')+ "/api/auth/verify-email"+ "?token=" + encodedToken+ "&email=" + encodedEmail;
            var safeUsername = HtmlEncoder.Default.Encode(user.Username);
            var safeLink = HtmlEncoder.Default.Encode(verifyLink);
            if (!user.EmailVerificationTokenExpires.HasValue)
            {
                throw new InvalidOperationException("Chưa có thời hạn xác thực email.");
            }
            var expiresAt = user.EmailVerificationTokenExpires.Value.ToString("dd/MM/yyyy HH:mm");

            var htmlBody = $@"
                    <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;'>
                        <h2 style='color: #333;'>Xin chào {safeUsername},</h2>

                        <p>Cảm ơn bạn đã đăng ký tài khoản TaskFlow!</p>

                        <p>Vui lòng nhấn nút bên dưới để xác thực email:</p>

                        <div style='text-align: center; margin: 30px 0;'>
                            <a href='{safeLink}'
                               style='display: inline-block;
                                      background-color: #5736FA;
                                      color: white;
                                      padding: 14px 28px;
                                      text-decoration: none;
                                      border-radius: 5px;
                                      font-size: 16px;'>
                                Xác thực Email
                            </a>
                        </div>

                        <p style='color: #666; font-size: 14px;'>
                            Link xác thực có hiệu lực đến {expiresAt} UTC.<br/>
                            Nếu bạn không yêu cầu xác thực tài khoản,
                            vui lòng bỏ qua email này.
                        </p>
                    </div>";
            await _emailService.SendAsync(user.Email,"TaskFlow - Xác thực tài khoản",htmlBody);
        }
        [AllowAnonymous]
        [HttpPost("resend-verification")]
        [EnableRateLimiting("SensitiveAuthLimiter")]
        public async Task<IActionResult> ResendVerification([FromBody] ResendVerificationDTO dto)
        {
            string email = dto.Email.Trim();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            string responseMessage ="Yêu cầu đã được tiếp nhận. Nếu tài khoản tồn tại "
                + "và chưa xác thực, vui lòng kiểm tra hộp thư và thư rác. "
                + "Nếu chưa nhận được thư, hãy thử lại sau.";

            // trả cùng thông báo để không công khai trạng thái tài khoản
            if (user == null)
            {
                return Ok(new
                {
                    message = responseMessage
                });
            }

            if (user.IsEmailVerified != 0)
            {
                return Ok(new
                {
                    message = responseMessage
                });
            }

            var now = DateTime.UtcNow;

            bool hasValidToken =
                !string.IsNullOrWhiteSpace(user.EmailVerificationToken)
                && user.EmailVerificationTokenExpires.HasValue
                && user.EmailVerificationTokenExpires.Value > now;

            // dùng lại token còn hạn để link cũ vẫn hoạt động
            if (!hasValidToken)
            {
                user.EmailVerificationToken = Convert.ToHexString(
                    RandomNumberGenerator.GetBytes(32));

                user.EmailVerificationTokenExpires = now.AddHours(24);

                await _context.SaveChangesAsync();
            }

            try
            {
                await SendVerificationEmailAsync(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Không thể gửi lại email xác thực cho user {UserId}",
                    user.UserId);
            }

            return Ok(new
            {
                message = responseMessage
            });
        }
    }
}
