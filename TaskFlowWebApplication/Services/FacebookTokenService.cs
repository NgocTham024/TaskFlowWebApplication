using System.Diagnostics;
using System.Net.Http.Headers;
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
        private static readonly TimeSpan FacebookTimeout = TimeSpan.FromSeconds(10);

        private readonly HttpClient _client;
        private readonly IConfiguration _configuration;
        private readonly ILogger<FacebookTokenService> _logger;

        public FacebookTokenService(
            HttpClient client,
            IConfiguration configuration,
            ILogger<FacebookTokenService> logger)
        {
            _client = client;
            _configuration = configuration;
            _logger = logger;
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
                using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                timeoutCts.CancelAfter(FacebookTimeout);

                // Chỉ cần debug_token: endpoint này đã xác minh token hợp lệ,
                // đúng app, đúng loại USER và trả về user_id.
                // Trước đây code gọi thêm /me chỉ để lấy email, nhưng email
                // không còn bắt buộc nên bỏ hẳn request thứ hai để giảm độ trễ.
                string debugUrl = "https://graph.facebook.com/" + Uri.EscapeDataString(version)
                    + "/debug_token?input_token=" + Uri.EscapeDataString(accessToken);
                using var debugRequest = new HttpRequestMessage(HttpMethod.Get, debugUrl);
                debugRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", appId + "|" + appSecret);

                var stopwatch = Stopwatch.StartNew();
                using var debugResponse = await _client.SendAsync(
                    debugRequest,
                    HttpCompletionOption.ResponseHeadersRead,
                    timeoutCts.Token);
                stopwatch.Stop();

                _logger.LogInformation(
                    "Facebook debug_token -> {StatusCode} in {ElapsedMs} ms",
                    (int)debugResponse.StatusCode,
                    stopwatch.ElapsedMilliseconds);

                if (!debugResponse.IsSuccessStatusCode)
                {
                    return new FacebookIdentity { Message = "Facebook không chấp nhận token đăng nhập." };
                }

                using var debugJson = JsonDocument.Parse(
                    await debugResponse.Content.ReadAsStringAsync(timeoutCts.Token));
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

                return new FacebookIdentity { Success = true, UserId = userId };
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning("Facebook debug_token quá thời gian chờ {TimeoutSeconds}s.", FacebookTimeout.TotalSeconds);
                return new FacebookIdentity { Message = "Facebook phản hồi quá chậm. Vui lòng thử lại." };
            }
            catch (Exception ex) when (ex is HttpRequestException || ex is TaskCanceledException
                || ex is JsonException || ex is KeyNotFoundException || ex is InvalidOperationException || ex is FormatException)
            {
                return new FacebookIdentity { Message = "Không xác minh được Facebook. Vui lòng thử lại." };
            }
        }
    }
}
