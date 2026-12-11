package com.hassan.tracker.dto;

import com.hassan.tracker.domain.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class Dtos {
    private Dtos() {}

    public record RegisterRequest(@NotBlank String companyName, @NotBlank String name,
                                  @NotBlank @Email String email, @NotBlank @Size(min = 8) String password) {}
    public record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank @Size(min = 8) String newPassword) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record UserDto(Long id, String name, String email, Role role, boolean active) {}
    public record AuthResponse(String token, UserDto user, String companyName) {}
    public record CreateUserRequest(@NotBlank String name, @NotBlank @Email String email,
                                    @NotBlank @Size(min = 8) String password, @NotNull Role role) {}

    public record ProjectRequest(@NotBlank String name, String customerName, String description,
                                 @NotNull Priority priority, ProjectStage stage, LocalDate startDate,
                                 LocalDate dueDate, BigDecimal budget, Long siteManagerId) {}
    public record StatusRequest(@NotNull ProjectStatus status, String note) {}
    public record ProjectDto(Long id, String code, String name, String customerName, String description,
                             ProjectStatus status, Priority priority, ProjectStage stage,
                             LocalDate startDate, LocalDate dueDate, BigDecimal budget,
                             Long managerId, String managerName, int progress,
                             long totalTasks, long doneTasks, boolean delayed,
                             Long siteManagerId, String siteManagerName, LocalDate lastReportDate) {}

    public record TaskRequest(@NotBlank String title, String description, Long assigneeId, LocalDate dueDate) {}
    public record TaskStatusRequest(@NotNull TaskStatus status) {}
    public record TaskDto(Long id, Long projectId, String title, String description, TaskStatus status,
                          Long assigneeId, String assigneeName, LocalDate dueDate) {}

    public record NoteRequest(@NotBlank @Size(max = 1000) String message) {}
    public record LogDto(Long id, Long projectId, String projectName, String author, String message,
                         ProjectStatus statusAtTime, LocalDateTime createdAt) {}

    public record DashboardDto(long totalProjects, long delayed, long completed, long inProgress,
                               Map<String, Long> byStatus, Map<String, Long> byStage, long myOpenTasks,
                               List<ProjectDto> dueSoon, List<LogDto> recentUpdates,
                               long reportsToday, List<ProjectDto> noUpdateToday) {}

    public record SubscriptionDto(Plan plan, LocalDate trialEndsAt, LocalDate planExpiresAt, boolean expired,
                                  int maxUsers, int maxProjects, long usedUsers, long usedProjects, int priceInr) {}
    public record UpgradeRequest(@NotNull Plan plan) {}

    public record ReportRequest(@NotBlank @Size(max = 1500) String workDone, @Min(0) @Max(100) int progressPercent,
                                @Min(0) int workersPresent, @Size(max = 500) String materialsUsed,
                                @Size(max = 1000) String issues, ProjectStage stage, List<String> photos,
                                @Size(max = 40) String clientKey) {}
    public record ReportDto(Long id, Long projectId, LocalDate reportDate, String authorName, String workDone,
                            int progressPercent, int workersPresent, String materialsUsed, String issues,
                            ProjectStage stage, LocalDateTime createdAt, List<String> photos) {}
    public record NotificationDto(Long id, Long projectId, String message, boolean seen, LocalDateTime createdAt) {}
    public record NotificationsResponse(long unread, List<NotificationDto> items) {}

    public record WorkerRequest(@NotBlank String name, String trade, @Min(0) int dailyWage) {}
    public record WorkerDto(Long id, String name, String trade, int dailyWage, boolean active,
                            Long siteManagerId, String siteManagerName) {}
    public record AttendanceRow(Long workerId, String name, String trade, AttendanceStatus status) {}
    public record AttendanceEntry(@NotNull Long workerId, @NotNull AttendanceStatus status) {}
    public record AttendanceSaveRequest(LocalDate date, @NotEmpty List<AttendanceEntry> entries) {}
    public record AttendanceSummaryRow(Long workerId, String name, String trade, int dailyWage,
                                       long present, long half, long absent, long wage) {}

    public record ChatTurn(String role, @Size(max = 1000) String text) {}
    public record AssistantRequest(@NotBlank @Size(max = 500) String message, @Size(max = 6) List<ChatTurn> history) {}
    public record AssistantReply(String answer, String mode) {}
}
