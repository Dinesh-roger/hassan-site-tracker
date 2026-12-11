package com.hassan.tracker.web;

import com.hassan.tracker.domain.ProjectStatus;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.service.ProjectService;
import com.hassan.tracker.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {
    private final ProjectService projects;
    private final TaskService tasks;

    @GetMapping
    public List<ProjectDto> list(@RequestParam(required = false) ProjectStatus status,
                                 @RequestParam(required = false) String q) {
        return projects.list(status, q);
    }

    @GetMapping("/{id}")
    public ProjectDto get(@PathVariable Long id) { return projects.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ProjectDto create(@Valid @RequestBody ProjectRequest r) { return projects.create(r); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ProjectDto update(@PathVariable Long id, @Valid @RequestBody ProjectRequest r) {
        return projects.update(id, r);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ProjectDto status(@PathVariable Long id, @Valid @RequestBody StatusRequest r) {
        return projects.changeStatus(id, r);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public void delete(@PathVariable Long id) { projects.delete(id); }

    // ----- timeline / notes -----
    @GetMapping("/{id}/updates")
    public List<LogDto> updates(@PathVariable Long id) { return projects.logs(id); }

    @PostMapping("/{id}/updates")
    public LogDto addNote(@PathVariable Long id, @Valid @RequestBody NoteRequest r) {
        return projects.addNote(id, r);
    }

    // ----- daily site reports (only the assigned Site Manager can post) -----
    @GetMapping("/{id}/reports")
    public List<ReportDto> reports(@PathVariable Long id) { return projects.reports(id); }

    @PostMapping("/{id}/reports")
    @PreAuthorize("hasRole('SITE_MANAGER')")
    public ReportDto submitReport(@PathVariable Long id, @Valid @RequestBody ReportRequest r) {
        return projects.submitReport(id, r);
    }

    // ----- tasks of a project -----
    @GetMapping("/{id}/tasks")
    public List<TaskDto> tasks(@PathVariable Long id) { return tasks.list(id); }

    @PostMapping("/{id}/tasks")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public TaskDto addTask(@PathVariable Long id, @Valid @RequestBody TaskRequest r) {
        return tasks.create(id, r);
    }
}
