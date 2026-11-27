using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskFlowWebApplication.Data;

namespace TaskFlowWebApplication.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/task-priorities")]
    public class TaskPrioritiesController : ControllerBase
    {
        private readonly AppDbContext _context;
        public TaskPrioritiesController(AppDbContext context)
        {
            _context = context;
        }
        [HttpGet]
        public async Task<IActionResult> GetPriorities()
        {
            var priorities = await _context.TaskPriorities.AsNoTracking().OrderBy(p => p.Level).
                Select(p => new
                {
                    p.Id,
                    p.Name,
                    p.Description,
                    p.Level
                }).ToListAsync();
            return Ok(priorities);
        }
    }
}
