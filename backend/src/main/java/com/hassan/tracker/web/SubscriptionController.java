package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.security.CurrentUser;
import com.hassan.tracker.service.SubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/subscription")
@RequiredArgsConstructor
public class SubscriptionController {
    private final SubscriptionService subs;

    @GetMapping
    public SubscriptionDto get() { return subs.get(CurrentUser.companyId()); }

    @PostMapping("/upgrade")
    @PreAuthorize("hasRole('ADMIN')")
    public SubscriptionDto upgrade(@Valid @RequestBody UpgradeRequest r) {
        return subs.upgrade(CurrentUser.companyId(), r.plan());
    }
}
