package com.hassan.tracker.service;

import com.hassan.tracker.domain.Company;
import com.hassan.tracker.domain.Project;
import com.hassan.tracker.domain.ProjectStatus;
import com.hassan.tracker.repo.CompanyRepository;
import com.hassan.tracker.repo.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Every evening: tell each site manager which running projects still have no report today. */
@Component
@RequiredArgsConstructor
public class ReminderJob {
    private final CompanyRepository companies;
    private final ProjectRepository projects;
    private final NotificationService notifier;

    @Scheduled(cron = "0 30 17 * * *", zone = "Asia/Kolkata")
    public void remindMissingReports() {
        LocalDate today = LocalDate.now();
        for (Company c : companies.findAll()) {
            Map<Long, List<String>> pending = new LinkedHashMap<>();
            for (Project p : projects.findByCompanyIdOrderByCreatedAtDesc(c.getId())) {
                if (p.getStatus() != ProjectStatus.IN_PROGRESS || p.getSiteManager() == null) continue;
                if (today.equals(p.getLastReportDate())) continue;
                pending.computeIfAbsent(p.getSiteManager().getId(), k -> new ArrayList<>()).add(p.getName());
            }
            pending.forEach((userId, names) -> notifier.push(c.getId(), userId, null,
                    "Reminder: today's report is still pending for " + String.join(", ", names)));
        }
    }
}
