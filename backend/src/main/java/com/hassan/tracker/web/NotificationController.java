package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.NotificationsResponse;
import com.hassan.tracker.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notifications;

    @GetMapping
    public NotificationsResponse list() { return notifications.mine(); }

    @PostMapping("/read-all")
    public void readAll() { notifications.markAllRead(); }
}
