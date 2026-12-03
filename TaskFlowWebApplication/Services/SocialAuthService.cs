
using Google.Apis.Auth;
using Microsoft.EntityFrameworkCore;
using TaskFlowWebApplication.Data;
using TaskFlowWebApplication.Models;

namespace TaskFlowWebApplication.Services
{
    public class SocialAuthService : ISocialAuthService
    {
        private readonly AppDbContext _context;
        private readonly ITwoFactorService _twoFactorService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<SocialAuthService> _logger;

        public SocialAuthService(
            AppDbContext context,
            ITwoFactorService twoFactorService,
            IConfiguration configuration,
            ILogger<SocialAuthService> logger)
        {
            _context = context;
            _twoFactorService = twoFactorService;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<SocialLoginResult> GoogleLoginAsync(string idToken)
        {
            if (string.IsNullOrWhiteSpace(idToken))
            {
                return new SocialLoginResult
                {
                    Success = false,
                    Message = "Google ID Token không được để trống."
                };
            }

            // 1. lấy google client id từ appsettings.json
            var clientId = _configuration[
                "GoogleAuthentication:ClientId"];

            if (string.IsNullOrWhiteSpace(clientId))
            {
                _logger.LogError(
                    "Google Client ID chưa được cấu hình.");

                return new SocialLoginResult
                {
                    Success = false,
                    Message = "Google Authentication chưa được cấu hình."
                };
            }

            // 2. xác minh google id token
            GoogleJsonWebSignature.Payload payload;

            try
            {
                var settings =
                    new GoogleJsonWebSignature.ValidationSettings
                    {
                        Audience = new[] { clientId }
                    };

                payload = await GoogleJsonWebSignature.ValidateAsync(
                    idToken,
                    settings);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "Google ID Token không hợp lệ.");

                return new SocialLoginResult
                {
                    Success = false,
                    Message = "Google ID Token không hợp lệ hoặc đã hết hạn."
                };
            }

            // 3. kiểm tra thông tin google
            if (string.IsNullOrWhiteSpace(payload.Subject) ||
                string.IsNullOrWhiteSpace(payload.Email) ||
                !payload.EmailVerified)
            {
                return new SocialLoginResult
                {
                    Success = false,
                    Message = "Tài khoản Google chưa xác minh email hoặc thiếu thông tin."
                };
            }

            return await CompleteSocialLoginAsync("Google", payload.Subject, payload.Email.Trim().ToLowerInvariant());
        }

        public async Task<SocialLoginResult> FacebookLoginAsync(string providerUserId, string email)
        {
            return await CompleteSocialLoginAsync("Facebook", providerUserId, email);
        }

        private async Task<SocialLoginResult> CompleteSocialLoginAsync(string provider, string providerUserId, string email)
        {
            // tìm tài khoản đã liên kết với nhà cung cấp
            var socialAccount = await _context.SocialAccounts
                .Include(x => x.User)
                .FirstOrDefaultAsync(x =>
                    x.Provider == provider &&
                    x.ProviderUserId == providerUserId);

            User? user;

            if (socialAccount != null)
            {
                // tài khoản đã liên kết
                user = socialAccount.User;

                if (user == null)
                {
                    return new SocialLoginResult
                    {
                        Success = false,
                        Message = "Không tìm thấy tài khoản TaskFlow liên kết."
                    };
                }
            }
            else
            {
                await using var transaction = await _context.Database.BeginTransactionAsync();

                string normalizedEmail = (email ?? string.Empty).Trim().ToLowerInvariant();

                // Facebook có thể không trả email khi ứng dụng chưa được cấp quyền email.
                // Vẫn tạo tài khoản bằng email nội bộ để không chặn đăng nhập.
                if (string.IsNullOrWhiteSpace(normalizedEmail))
                {
                    string placeholderBase = provider.ToLowerInvariant() + "_" + providerUserId;
                    normalizedEmail = placeholderBase + "@social.local";

                    int emailSuffix = 1;
                    while (await _context.Users.AnyAsync(x => x.Email == normalizedEmail))
                    {
                        normalizedEmail = placeholderBase + "_" + emailSuffix++ + "@social.local";
                    }
                }

                // kiểm tra email đã tồn tại trong taskflow chưa
                user = await _context.Users
                    .FirstOrDefaultAsync(x => x.Email == normalizedEmail);

                if (user != null)
                {
                    if (provider == "Facebook")
                    {
                        return new SocialLoginResult { Message = "Email này đã có tài khoản TaskFlow. Vui lòng đăng nhập bằng phương thức cũ; chưa hỗ trợ tự liên kết Facebook theo email." };
                    }

                    // chỉ tự động liên kết nếu email taskflow đã xác minh
                    if (user.IsEmailVerified == 0)
                    {
                        return new SocialLoginResult
                        {
                            Success = false,
                            Message = "Email TaskFlow chưa được xác minh. Vui lòng xác minh email trước."
                        };
                    }
                }
                else
                {
                    // 6. tạo tài khoản taskflow mới
                    var usernameBase = provider.ToLowerInvariant() + "_" +
                        providerUserId[..Math.Min(12, providerUserId.Length)];

                    var username = usernameBase;
                    var suffix = 1;

                    while (await _context.Users.AnyAsync(
                        x => x.Username == username))
                    {
                        username = $"{usernameBase}_{suffix++}";
                    }

                    // tạo mật khẩu ngẫu nhiên cho tài khoản đăng nhập mạng xã hội
                    var randomPassword =
                        Convert.ToBase64String(
                            System.Security.Cryptography.RandomNumberGenerator
                                .GetBytes(48));

                    user = new User
                    {
                        Username = username,
                        Email = normalizedEmail,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(
                            randomPassword),
                        IsEmailVerified = 1, IsActive = 1, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow
                    };

                    var defaultRole = await _context.Roles
                        .SingleOrDefaultAsync(r => r.Name == "User");

                    if (defaultRole == null)
                    {
                        return new SocialLoginResult
                        {
                            Success = false,
                            Message = "Chưa cấu hình role User cho tài khoản mới."
                        };
                    }

                    _context.Users.Add(user);
                    await _context.SaveChangesAsync();
                    _context.UserRoles.Add(new UserRole
                    {
                        UserId = user.UserId,
                        RoleId = defaultRole.Id
                    });
                }

                if (user.IsActive != 1)
                {
                    return new SocialLoginResult
                    {
                        Success = false,
                        Message = "Tài khoản đã bị vô hiệu hóa."
                    };
                }

                // lưu liên kết với tài khoản taskflow
                var newSocialAccount = new SocialAccount
                {
                    UserId = user.UserId,
                    Provider = provider,
                    ProviderUserId = providerUserId,
                    CreatedAt = DateTime.UtcNow
                };

                _context.SocialAccounts.Add(newSocialAccount);

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }

            if (user.IsActive != 1)
            {
                return new SocialLoginResult
                {
                    Success = false,
                    Message = "Tài khoản đã bị vô hiệu hóa."
                };
            }

            // 8. kiểm tra tài khoản có bật 2fa không
            var twoFactor = await _context.UserTwoFactors
                .FirstOrDefaultAsync(x => x.UserId == user.UserId);

            if (twoFactor?.IsEnabled == 1 || user.TwoFactorEnabled == 1)
            {
                var challengeToken =
                    await _twoFactorService.CreateLoginChallengeAsync(
                        user.UserId);

                return new SocialLoginResult
                {
                    Success = true,
                    Message = "Vui lòng xác minh OTP để hoàn tất đăng nhập.",
                    UserId = user.UserId,
                    RequiresTwoFactor = true,
                    ChallengeToken = challengeToken
                };
            }

            // 9. không bật 2fa: trả userid để controller cấp jwt
            return new SocialLoginResult
            {
                Success = true,
                Message = "Đăng nhập " + provider + " thành công.",
                UserId = user.UserId,
                RequiresTwoFactor = false
            };
        }
    }
}
