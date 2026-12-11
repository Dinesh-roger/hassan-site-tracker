package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.DashboardDto;
import com.hassan.tracker.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {
    private final DashboardService dashboard;

    @GetMapping
    public DashboardDto get() { return dashboard.get(); }
}
