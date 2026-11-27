using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace TaskFlowWebApplication.Controller
{
    public partial class AuthController
    {
        [AllowAnonymous]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            if (Request.Cookies.TryGetValue("refreshToken", out var rawToken)
                && !string.IsNullOrWhiteSpace(rawToken))
            {
                var tokenHash =TaskFlowWebApplication.Helpers.RefreshTokenHelper.HashToken(rawToken);
                var storedToken = await _context.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash);
                if (storedToken != null)
                {
                    storedToken.RevokedAt ??= DateTime.UtcNow;
                    var user = await _context.Users.FirstOrDefaultAsync(u =>u.UserId == storedToken.UserId&& u.RefreshToken == tokenHash);
                    if (user != null)
                    {
                        user.RefreshToken = null;
                        user.RefreshTokenExpiryTime = null;
                    }

                    await _context.SaveChangesAsync();
                }
            }
            Response.Cookies.Delete("refreshToken", new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Strict,
                Path = "/"
            });

            return Ok(new { message = "Đăng xuất thành công." });
        }
    }
}
