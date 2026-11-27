using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using TaskFlowWebApplication.DTOs;

namespace TaskFlowWebApplication.Controller
{
    public partial class AuthController
    {
        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> GetMe()
        {
            // Lấy UserId từ JWT đã được xác thực
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(userIdClaim) ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new
                {
                    message = "Token không hợp lệ."
                });
            }

            // Tìm user trong database
            var user = await _context.Users
                .AsNoTracking()
                .Include(u => u.UserTwoFactors)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài khoản."
                });
            }

            // Trả về thông tin bao gồm avatar và trạng thái 2FA
            return Ok(new
            {
                userId = user.UserId,
                username = user.Username,
                email = user.Email,
                phone = user.Phone,
                fullName = user.FullName,
                avatar = user.Avatar,
                isEmailVerified = user.IsEmailVerified,
                twoFactorEnabled = user.UserTwoFactors.Any(factor => factor.IsEnabled == 1) ? 1 : 0
            });
        }

        [Authorize]
        [HttpPut("me")]
        public async Task<IActionResult> UpdateMe([FromBody] UpdateProfileDTO updateProfileDTO)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Token không hợp lệ." });
            }
            var user = await _context.Users
                .Include(u => u.UserTwoFactors)
                .FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null)
            {
                return NotFound(new { message = "Không tìm thấy tài khoản." });
            }
            if (!string.IsNullOrWhiteSpace(updateProfileDTO.Username) && updateProfileDTO.Username != user.Username)
            {
                var usernameExists = await _context.Users.AnyAsync(u => u.Username == updateProfileDTO.Username && u.UserId != userId);
                if (usernameExists)
                {
                    return BadRequest(new
                    { 
                        message = "Username đã tồn tại." 
                    });
                }
                user.Username = updateProfileDTO.Username;
            }
            if (!string.IsNullOrWhiteSpace(updateProfileDTO.Email) && updateProfileDTO.Email != user.Email)
            {
                var emailExists = await _context.Users.AnyAsync(u => u.Email == updateProfileDTO.Email && u.UserId != userId);
                if (emailExists)
                {
                    return BadRequest(new 
                    {
                        message = "Email đã tồn tại." 
                    });
                }
                user.Email = updateProfileDTO.Email;
                user.IsEmailVerified = 0; // reset khi đổi email
            }
            if (updateProfileDTO.Phone != null)
            {
                user.Phone = updateProfileDTO.Phone;
            }
            if (updateProfileDTO.FullName != null)
            {
                user.FullName = updateProfileDTO.FullName;
            }

            user.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật thông tin thành công.",
                user = new
                {
                    user.UserId,
                    user.Username,
                    user.Email,
                    user.Phone,
                    fullName = user.FullName,
                    avatar = user.Avatar,
                    user.IsEmailVerified,
                    twoFactorEnabled = user.UserTwoFactors.Any(factor => factor.IsEnabled == 1) ? 1 : 0
                }
            });
        }

        /// <summary>
        /// Upload hoặc thay đổi ảnh đại diện.
        /// POST /api/auth/me/avatar
        /// Content-Type: multipart/form-data
        /// </summary>
        [Authorize]
        [HttpPost("me/avatar")]
        public async Task<IActionResult> UploadAvatar(IFormFile file)
        {
            // --- Xác thực người dùng ---
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Token không hợp lệ." });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null)
            {
                return NotFound(new { message = "Không tìm thấy tài khoản." });
            }

            // --- Kiểm tra file ---
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { message = "Vui lòng chọn file ảnh." });
            }

            // Giới hạn kích thước 1 MB
            const long maxSize = 1 * 1024 * 1024;
            if (file.Length > maxSize)
            {
                return BadRequest(new { message = "File ảnh không được vượt quá 1 MB." });
            }

            // Chỉ cho phép JPG, PNG, WebP
            var allowedTypes = new[] { "image/jpeg", "image/png", "image/webp" };
            if (!allowedTypes.Contains(file.ContentType.ToLower()))
            {
                return BadRequest(new { message = "Chỉ chấp nhận ảnh JPG, PNG hoặc WebP." });
            }

            // --- Lưu file ---
            // Tạo thư mục wwwroot/avatars nếu chưa có
            var avatarsFolder = Path.Combine(
                _configuration.GetValue<string>("WebRootPath") 
                ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"),
                "avatars");

            if (!Directory.Exists(avatarsFolder))
            {
                Directory.CreateDirectory(avatarsFolder);
            }

            // Xóa avatar cũ nếu tồn tại
            if (!string.IsNullOrEmpty(user.Avatar))
            {
                var oldFilePath = Path.Combine(
                    Directory.GetCurrentDirectory(), "wwwroot",
                    user.Avatar.TrimStart('/'));

                if (System.IO.File.Exists(oldFilePath))
                {
                    System.IO.File.Delete(oldFilePath);
                }
            }

            // Tạo tên file duy nhất: avatar_{userId}_{timestamp}.{ext}
            var extension = Path.GetExtension(file.FileName).ToLower();
            if (string.IsNullOrEmpty(extension))
            {
                extension = file.ContentType switch
                {
                    "image/jpeg" => ".jpg",
                    "image/png" => ".png",
                    "image/webp" => ".webp",
                    _ => ".jpg"
                };
            }

            var fileName = $"avatar_{userId}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}{extension}";
            var filePath = Path.Combine(avatarsFolder, fileName);

            // Ghi file ra đĩa
            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            // --- Cập nhật database ---
            var avatarUrl = $"/avatars/{fileName}";
            user.Avatar = avatarUrl;
            user.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật ảnh đại diện thành công.",
                avatar = avatarUrl
            });
        }

        /// <summary>
        /// Xóa ảnh đại diện (đặt lại mặc định).
        /// DELETE /api/auth/me/avatar
        /// </summary>
        [Authorize]
        [HttpDelete("me/avatar")]
        public async Task<IActionResult> DeleteAvatar()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Token không hợp lệ." });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null)
            {
                return NotFound(new { message = "Không tìm thấy tài khoản." });
            }

            // Xóa file trên đĩa nếu có
            if (!string.IsNullOrEmpty(user.Avatar))
            {
                var filePath = Path.Combine(
                    Directory.GetCurrentDirectory(), "wwwroot",
                    user.Avatar.TrimStart('/'));

                if (System.IO.File.Exists(filePath))
                {
                    System.IO.File.Delete(filePath);
                }
            }

            user.Avatar = null;
            user.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Đã xóa ảnh đại diện." });
        }
    }
}
