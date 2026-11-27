using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace TaskFlowWebApplication.Services
{
    public class FacebookIdentity
    {
        public bool Success { get; set; }
        public bool ConfigurationMissing { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
    }

    public class FacebookTokenService
    {
        private readonly HttpClient _client;
        private readonly IConfiguration _configuration;

        public FacebookTokenService(HttpClient client, IConfiguration configuration)
        {
            _client = client;
            _configuration = configuration;
        }

        public async Task<FacebookIdentity> ValidateAsync(string accessToken, CancellationToken cancellationToken)
        {
            string? appId = _configuration["FacebookAuthentication:AppId"];
            string? appSecret = _configuration["FacebookAuthentication:AppSecret"];
            string version = _configuration["FacebookAuthentication:ApiVersion"] ?? "v27.0";
            if (string.IsNullOrWhiteSpace(appId) || string.IsNullOrWhiteSpace(appSecret))
            {
                return new FacebookIdentity { ConfigurationMissing = true, Message = "Backend chưa cấu hình Facebook App ID và App Secret." };
            }

            if (string.IsNullOrWhiteSpace(accessToken) || accessToken.Length > 4096)
            {
                return new FacebookIdentity { Message = "Facebook access token không hợp lệ." };
            }

            try
            {
                // kiểm tra token thuộc đúng ứng dụng và còn hiệu lực
                string debugUrl = "https://graph.facebook.com/" + Uri.EscapeDataString(version)
                    + "/debug_token?input_token=" + Uri.EscapeDataString(accessToken);
                using var debugRequest = new HttpRequestMessage(HttpMethod.Get, debugUrl);
                debugRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", appId + "|" + appSecret);
                using var debugResponse = await _client.SendAsync(debugRequest, cancellationToken);
                if (!debugResponse.IsSuccessStatusCode)
                {
                    return new FacebookIdentity { Message = "Facebook không chấp nhận token đăng nhập." };
                }

                using var debugJson = JsonDocument.Parse(await debugResponse.Content.ReadAsStringAsync(cancellationToken));
                var data = debugJson.RootElement.GetProperty("data");
                long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                string? userId = data.GetProperty("user_id").GetString();
                if (!data.GetProperty("is_valid").GetBoolean()
                    || data.GetProperty("app_id").GetString() != appId
                    || data.GetProperty("type").GetString() != "USER"
                    || string.IsNullOrWhiteSpace(userId)
                    || data.GetProperty("expires_at").GetInt64() <= now
                    || (data.TryGetProperty("data_access_expires_at", out var expiry)
                        && expiry.GetInt64() != 0 && expiry.GetInt64() <= now))
                {
                    return new FacebookIdentity { Message = "Token Facebook sai ứng dụng hoặc đã hết hạn." };
                }

                using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(appSecret));
                string proof = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(accessToken))).ToLowerInvariant();
                string profileUrl = "https://graph.facebook.com/" + Uri.EscapeDataString(version)
                    + "/me?fields=id,email&appsecret_proof=" + proof;
                using var profileRequest = new HttpRequestMessage(HttpMethod.Get, profileUrl);
                profileRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
                using var profileResponse = await _client.SendAsync(profileRequest, cancellationToken);
                if (!profileResponse.IsSuccessStatusCode)
                {
                    return new FacebookIdentity { Message = "Không lấy được thông tin Facebook." };
                }

                using var profileJson = JsonDocument.Parse(await profileResponse.Content.ReadAsStringAsync(cancellationToken));
                var profile = profileJson.RootElement;
                if (profile.GetProperty("id").GetString() != userId)
                {
                    return new FacebookIdentity { Message = "Thông tin Facebook không khớp token." };
                }

                string email = profile.TryGetProperty("email", out var emailValue) ? emailValue.GetString() ?? "" : "";
                return new FacebookIdentity { Success = true, UserId = userId, Email = email.Trim().ToLowerInvariant() };
            }
            catch (Exception ex) when (ex is HttpRequestException || ex is TaskCanceledException
                || ex is JsonException || ex is KeyNotFoundException || ex is InvalidOperationException || ex is FormatException)
            {
                return new FacebookIdentity { Message = "Không xác minh được Facebook. Vui lòng thử lại." };
            }
        }
    }
}
