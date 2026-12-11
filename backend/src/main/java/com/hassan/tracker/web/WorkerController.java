package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.service.WorkerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/workers")
@RequiredArgsConstructor
public class WorkerController {
    private final WorkerService workers;

    @GetMapping
    public List<WorkerDto> list() { return workers.list(); }

    @PostMapping
    @PreAuthorize("hasRole('SITE_MANAGER')")
    public WorkerDto create(@Valid @RequestBody WorkerRequest r) { return workers.create(r); }

    @PatchMapping("/{id}/active")
    public WorkerDto setActive(@PathVariable Long id, @RequestParam boolean value) {
        return workers.setActive(id, value);
    }
}
