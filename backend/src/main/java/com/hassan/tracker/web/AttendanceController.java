package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.service.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/projects/{id}/attendance")
@RequiredArgsConstructor
public class AttendanceController {
    private final AttendanceService attendance;

    @GetMapping
    public List<AttendanceRow> day(@PathVariable Long id,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return attendance.day(id, date);
    }

    @GetMapping("/summary")
    public List<AttendanceSummaryRow> summary(@PathVariable Long id) { return attendance.summary(id); }

    @PutMapping
    @PreAuthorize("hasRole('SITE_MANAGER')")
    public void save(@PathVariable Long id, @Valid @RequestBody AttendanceSaveRequest r) {
        attendance.save(id, r);
    }
}
