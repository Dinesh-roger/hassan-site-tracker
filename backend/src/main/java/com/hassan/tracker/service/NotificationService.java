package com.hassan.tracker.service;

import com.hassan.tracker.domain.Notification;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.NotificationRepository;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository repo;

    public void push(Long companyId, Long userId, Long projectId, String message) {
        if (userId == null) return;
        Notification n = new Notification();
        n.setCompanyId(companyId);
        n.setUserId(userId);
        n.setProjectId(projectId);
        n.setMessage(message.length() > 480 ? message.substring(0, 480) : message);
        repo.save(n);
    }

    public NotificationsResponse mine() {
        Long uid = CurrentUser.get().userId();
        List<NotificationDto> items = repo.findTop30ByUserIdOrderByCreatedAtDesc(uid).stream()
                .map(n -> new NotificationDto(n.getId(), n.getProjectId(), n.getMessage(), n.isSeen(), n.getCreatedAt()))
                .toList();
        return new NotificationsResponse(repo.countByUserIdAndSeenFalse(uid), items);
    }

    public void markAllRead() {
        var unseen = repo.findByUserIdAndSeenFalse(CurrentUser.get().userId());
        unseen.forEach(n -> n.setSeen(true));
        repo.saveAll(unseen);
    }
}
