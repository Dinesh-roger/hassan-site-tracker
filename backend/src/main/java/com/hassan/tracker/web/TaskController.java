package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {
    private final TaskService tasks;

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public TaskDto update(@PathVariable Long id, @Valid @RequestBody TaskRequest r) { return tasks.update(id, r); }

    @PatchMapping("/{id}/status")
    public TaskDto status(@PathVariable Long id, @Valid @RequestBody TaskStatusRequest r) {
        return tasks.setStatus(id, r.status());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public void delete(@PathVariable Long id) { tasks.delete(id); }
}
