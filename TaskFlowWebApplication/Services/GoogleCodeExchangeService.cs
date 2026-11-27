using System.Text.Json;

namespace TaskFlowWebApplication.Services
{
    public class GoogleCodeExchangeResult
    {
        public bool Success { get; set; }
        public bool ConfigurationMissing { get; set; }
        public string IdToken { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
    }

    public class GoogleCodeExchangeService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _configuration;
        private readonly ILogger<GoogleCodeExchangeService> _logger;

        public GoogleCodeExchangeService(HttpClient httpClient, IConfiguration configuration,
            ILogger<GoogleCodeExchangeService> logger)
        {
            _httpClient = httpClient;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<GoogleCodeExchangeResult> ExchangeAsync(
            string code, string redirectUri, CancellationToken cancellationToken)
        {
            var clientId = _configuration["GoogleAuthentication:ClientId"];
            var clientSecret = _configuration["GoogleAuthentication:ClientSecret"];
            if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
            {
                return new GoogleCodeExchangeResult
                {
                    ConfigurationMissing = true,
                    Message = "Backend chưa cấu hình Google Client ID hoặc Client Secret cho đăng nhập popup."
                };
            }

            var values = new Dictionary<string, string>
            {
                ["code"] = code,
                ["client_id"] = clientId,
                ["client_secret"] = clientSecret,
                ["redirect_uri"] = redirectUri,
                ["grant_type"] = "authorization_code"
            };

            try
            {
                using var content = new FormUrlEncodedContent(values);
                using var response = await _httpClient.PostAsync(
                    "https://oauth2.googleapis.com/token", content, cancellationToken);
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogWarning("Google code exchange failed with HTTP {StatusCode}.",
                        (int)response.StatusCode);
                    return new GoogleCodeExchangeResult
                    {
                        Message = "Google từ chối mã đăng nhập. Kiểm tra cấu hình OAuth hoặc đăng nhập lại."
                    };
                }

                using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
                using var document = await JsonDocument.ParseAsync(stream,
                    cancellationToken: cancellationToken);
                if (!document.RootElement.TryGetProperty("id_token", out var tokenElement))
                {
                    return new GoogleCodeExchangeResult
                    {
                        Message = "Google chưa trả ID token. Hãy cho phép thông tin email và hồ sơ."
                    };
                }

                var idToken = tokenElement.GetString();
                if (string.IsNullOrWhiteSpace(idToken))
                {
                    return new GoogleCodeExchangeResult { Message = "Google trả ID token rỗng." };
                }

                return new GoogleCodeExchangeResult { Success = true, IdToken = idToken };
            }
            catch (Exception ex) when (ex is HttpRequestException || ex is TaskCanceledException
                || ex is JsonException)
            {
                _logger.LogWarning("Google code exchange could not finish ({ErrorType}).", ex.GetType().Name);
                return new GoogleCodeExchangeResult
                {
                    Message = "Không kết nối được Google để hoàn tất đăng nhập. Vui lòng thử lại."
                };
            }
        }
    }
}
