package com.hassan.tracker.service;

import com.hassan.tracker.domain.*;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.*;
import com.hassan.tracker.security.AuthPrincipal;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TaskService {
    private final TaskRepository tasks;
    private final ProjectRepository projects;
    private final ProjectService projectService;
    private final SubscriptionService subs;
    private final NotificationService notifier;

    private static TaskDto toDto(Task t) {
        AppUser a = t.getAssignee();
        return new TaskDto(t.getId(), t.getProjectId(), t.getTitle(), t.getDescription(), t.getStatus(),
                a == null ? null : a.getId(), a == null ? null : a.getName(), t.getDueDate());
    }

    /** A manager gives tasks only to the project's own site manager (default when nothing is chosen). */
    private AppUser assigneeFor(Project p, Long requested) {
        AppUser site = p.getSiteManager();
        if (requested == null) return site;
        if (site == null || !site.getId().equals(requested))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tasks can be given only to this project's site manager");
        return site;
    }

    private Task find(Long id) {
        return tasks.findByIdAndCompanyId(id, CurrentUser.companyId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
    }

    public List<TaskDto> list(Long projectId) {
        Project p = projectService.find(projectId);
        return tasks.findByProjectIdAndCompanyIdOrderByCreatedAtAsc(p.getId(), p.getCompanyId())
                .stream().map(TaskService::toDto).toList();
    }

    public TaskDto create(Long projectId, TaskRequest r) {
        subs.assertWritable(CurrentUser.companyId());
        Project p = projectService.find(projectId);
        Task t = new Task();
        t.setCompanyId(p.getCompanyId());
        t.setProjectId(p.getId());
        t.setTitle(r.title().trim());
        t.setDescription(r.description());
        t.setAssignee(assigneeFor(p, r.assigneeId()));
        t.setDueDate(r.dueDate());
        t = tasks.save(t);
        if (t.getAssignee() != null)
            notifier.push(p.getCompanyId(), t.getAssignee().getId(), p.getId(),
                    "New task from " + CurrentUser.get().name() + ": " + t.getTitle() + " (" + p.getName() + ")");
        return toDto(t);
    }

    public TaskDto update(Long id, TaskRequest r) {
        subs.assertWritable(CurrentUser.companyId());
        Task t = find(id);
        Project p = projectService.find(t.getProjectId());
        t.setTitle(r.title().trim());
        t.setDescription(r.description());
        t.setAssignee(assigneeFor(p, r.assigneeId()));
        t.setDueDate(r.dueDate());
        return toDto(tasks.save(t));
    }

    /** Admin/Manager can change any task. A Site Manager can change tasks of his own projects only. */
    @Transactional
    public TaskDto setStatus(Long id, TaskStatus status) {
        subs.assertWritable(CurrentUser.companyId());
        AuthPrincipal me = CurrentUser.get();
        Task t = find(id);
        if (me.role() == Role.SITE_MANAGER) projectService.find(t.getProjectId());
        t.setStatus(status);
        tasks.save(t);

        // first task started -> project automatically moves from PLANNED to IN_PROGRESS
        if (status == TaskStatus.IN_PROGRESS) {
            projects.findByIdAndCompanyId(t.getProjectId(), t.getCompanyId()).ifPresent(p -> {
                if (p.getStatus() == ProjectStatus.PLANNED) {
                    p.setStatus(ProjectStatus.IN_PROGRESS);
                    projects.save(p);
                    projectService.log(p, "Work started: status moved to IN_PROGRESS");
                }
            });
        }
        return toDto(t);
    }

    public void delete(Long id) {
        tasks.delete(find(id));
    }
}
