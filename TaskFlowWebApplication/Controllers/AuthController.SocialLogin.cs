using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

using Microsoft.AspNetCore.Mvc;
using TaskFlowWebApplication.DTOs;
using TaskFlowWebApplication.Services;

namespace TaskFlowWebApplication.Controller
{
    public partial class AuthController
    {
        [AllowAnonymous]
        [HttpPost("google")]
        [EnableRateLimiting("LoginLimiter")]
        public async Task<IActionResult> GoogleLogin(
            [FromBody] GoogleLoginDTO dto)
        {
            return await CompleteGoogleLoginAsync(dto.IdToken);
        }

        [AllowAnonymous]
        [HttpPost("google/code")]
        [EnableRateLimiting("LoginLimiter")]
        public async Task<IActionResult> GoogleCodeLogin(
            [FromBody] GoogleCodeLoginDTO dto,
            [FromServices] GoogleCodeExchangeService exchangeService,
            CancellationToken cancellationToken)
        {
            var frontendUrl = _configuration["AppSettings:FrontendBaseUrl"];
            if (!Uri.TryCreate(frontendUrl, UriKind.Absolute, out var frontendUri)
                || (frontendUri.Scheme != "https" && frontendUri.Scheme != "http"))
            {
                return StatusCode(503, new { message = "Chưa cấu hình AppSettings:FrontendBaseUrl hợp lệ." });
            }

            var expectedOrigin = frontendUri.GetLeftPart(UriPartial.Authority);
            var origin = Request.Headers["Origin"].ToString();
            var requestedWith = Request.Headers["X-Requested-With"].ToString();
            if (!string.Equals(origin, expectedOrigin, StringComparison.OrdinalIgnoreCase)
                || requestedWith != "XMLHttpRequest")
            {
                return BadRequest(new { message = "Nguồn yêu cầu đăng nhập Google không hợp lệ." });
            }

            var exchange = await exchangeService.ExchangeAsync(dto.Code, expectedOrigin, cancellationToken);
            if (!exchange.Success)
            {
                if (exchange.ConfigurationMissing)
                {
                    return StatusCode(503, new { message = exchange.Message });
                }

                return BadRequest(new { message = exchange.Message });
            }

            return await CompleteGoogleLoginAsync(exchange.IdToken);
        }

        [AllowAnonymous]
        [HttpPost("facebook")]
        [EnableRateLimiting("LoginLimiter")]
        public async Task<IActionResult> FacebookLogin(
            [FromBody] FacebookLoginDTO dto,
            [FromServices] FacebookTokenService facebookTokenService,
            CancellationToken cancellationToken)
        {
            var frontendUrl = _configuration["AppSettings:FrontendBaseUrl"];
            if (!Uri.TryCreate(frontendUrl, UriKind.Absolute, out var frontendUri)
                || (frontendUri.Scheme != "https" && frontendUri.Scheme != "http"))
            {
                return StatusCode(503, new { message = "Frontend origin is not configured." });
            }

            string expectedOrigin = frontendUri.GetLeftPart(UriPartial.Authority);
            if (!string.Equals(Request.Headers["Origin"].ToString(), expectedOrigin, StringComparison.OrdinalIgnoreCase)
                || Request.Headers["X-Requested-With"].ToString() != "XMLHttpRequest")
            {
                return BadRequest(new { message = "Invalid Facebook login origin." });
            }

            var identity = await facebookTokenService.ValidateAsync(dto.AccessToken, cancellationToken);
            if (!identity.Success)
            {
                if (identity.ConfigurationMissing)
                {
                    return StatusCode(503, new { message = identity.Message });
                }

                return Unauthorized(new { message = identity.Message });
            }

            var result = await _socialAuthService.FacebookLoginAsync(identity.UserId, identity.Email);
            return await CompleteSocialLoginResultAsync(result);
        }

        private async Task<IActionResult> CompleteGoogleLoginAsync(string idToken)
        {
            // xác minh id token ở backend trước khi cấp phiên taskflow
            var result = await _socialAuthService.GoogleLoginAsync(idToken);
            return await CompleteSocialLoginResultAsync(result);
        }

        private async Task<IActionResult> CompleteSocialLoginResultAsync(SocialLoginResult result)
        {
            if (!result.Success || result.UserId == null)
            {
                return Unauthorized(new
                {
                    message = result.Message
                });
            }

            // 2. nếu tài khoản bật 2fa
            if (result.RequiresTwoFactor)
            {
                return Ok(new
                {
                    requiresTwoFactor = true,
                    challengeToken = result.ChallengeToken,
                    message = result.Message
                });
            }

            // 3. lấy user để cấp jwt
            var user = await _context.Users.FindAsync(result.UserId.Value);

            if (user == null)
            {
                return Unauthorized(new
                {
                    message = "Không tìm thấy tài khoản TaskFlow."
                });
            }

            // 4. cấp access token và refresh token
            return await CompleteLoginAsync(user);
        }
    }
}
