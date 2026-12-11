package com.hassan.tracker.service;

import com.hassan.tracker.domain.*;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.*;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private final ProjectRepository projects;
    private final TaskRepository tasks;
    private final ProjectLogRepository logs;
    private final ProjectService projectService;

    public DashboardDto get() {
        Long cid = CurrentUser.companyId();
        List<Project> all = projectService.visibleProjects();
        List<ProjectDto> dtos = projectService.toDtos(all);

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (ProjectStatus s : ProjectStatus.values())
            byStatus.put(s.name(), dtos.stream().filter(d -> d.status() == s).count());

        Map<String, Long> byStage = new LinkedHashMap<>();
        for (ProjectStage s : ProjectStage.values())
            byStage.put(s.name(), dtos.stream()
                    .filter(d -> d.stage() == s && (d.status() == ProjectStatus.IN_PROGRESS
                            || d.status() == ProjectStatus.PLANNED)).count());

        List<ProjectDto> dueSoon = dtos.stream()
                .filter(d -> d.dueDate() != null
                        && d.status() != ProjectStatus.COMPLETED && d.status() != ProjectStatus.CANCELLED)
                .sorted(Comparator.comparing(ProjectDto::dueDate)).limit(5).toList();

        Map<Long, String> names = new HashMap<>();
        all.forEach(p -> names.put(p.getId(), p.getName()));
        List<LogDto> recent = logs.findTop8ByCompanyIdOrderByCreatedAtDesc(cid).stream().filter(l -> names.containsKey(l.getProjectId()))
                .map(l -> new LogDto(l.getId(), l.getProjectId(), names.getOrDefault(l.getProjectId(), "-"),
                        l.getAuthor(), l.getMessage(), l.getStatusAtTime(), l.getCreatedAt())).toList();

        long myOpen = tasks.countByCompanyIdAndAssignee_IdAndStatusNot(
                cid, CurrentUser.get().userId(), TaskStatus.DONE);

        LocalDate today = LocalDate.now();
        long reportsToday = dtos.stream().filter(x -> today.equals(x.lastReportDate())).count();
        List<ProjectDto> noUpdate = dtos.stream()
                .filter(x -> x.status() == ProjectStatus.IN_PROGRESS && x.siteManagerId() != null && !today.equals(x.lastReportDate()))
                .toList();

        return new DashboardDto(dtos.size(),
                dtos.stream().filter(ProjectDto::delayed).count(),
                byStatus.get("COMPLETED"), byStatus.get("IN_PROGRESS"),
                byStatus, byStage, myOpen, dueSoon, recent, reportsToday, noUpdate);
    }
}
