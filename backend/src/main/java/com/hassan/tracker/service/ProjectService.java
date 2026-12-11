package com.hassan.tracker.service;

import com.hassan.tracker.domain.*;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.*;
import com.hassan.tracker.security.AuthPrincipal;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProjectService {
    private final ProjectRepository projects;
    private final TaskRepository tasks;
    private final ProjectLogRepository logs;
    private final UserRepository users;
    private final DailyReportRepository reports;
    private final SubscriptionService subs;
    private final NotificationService notifier;
    private final FileStorageService files;
    private final AttendanceRepository attendanceRepo;

    /** Site managers see only the projects assigned to them. */
    private boolean canSee(Project p) {
        AuthPrincipal me = CurrentUser.get();
        return me.role() != Role.SITE_MANAGER
                || (p.getSiteManager() != null && p.getSiteManager().getId().equals(me.userId()));
    }

    /** One grouped query for the whole list instead of two count queries per project. */
    public List<ProjectDto> toDtos(List<Project> list) {
        Map<Long, long[]> counts = new HashMap<>();   // projectId -> [total, done]
        if (!list.isEmpty()) {
            for (Object[] row : tasks.countByProjectAndStatus(CurrentUser.companyId())) {
                long[] c = counts.computeIfAbsent((Long) row[0], k -> new long[2]);
                long n = (Long) row[2];
                c[0] += n;
                if (row[1] == TaskStatus.DONE) c[1] += n;
            }
        }
        return list.stream().map(p -> build(p, counts.getOrDefault(p.getId(), new long[2]))).toList();
    }

    public ProjectDto toDto(Project p) {
        return build(p, new long[]{tasks.countByProjectId(p.getId()),
                tasks.countByProjectIdAndStatus(p.getId(), TaskStatus.DONE)});
    }

    private ProjectDto build(Project p, long[] c) {
        long total = c[0];
        long done = c[1];
        int progress = p.getReportedProgress() != null ? p.getReportedProgress()
                : (total > 0 ? (int) Math.round(done * 100.0 / total) : 0);
        if (p.getStatus() == ProjectStatus.COMPLETED) progress = 100;
        boolean open = p.getStatus() != ProjectStatus.COMPLETED && p.getStatus() != ProjectStatus.CANCELLED;
        boolean delayed = open && p.getDueDate() != null && p.getDueDate().isBefore(LocalDate.now());
        AppUser m = p.getManager();
        AppUser s = p.getSiteManager();
        return new ProjectDto(p.getId(), p.getCode(), p.getName(), p.getCustomerName(), p.getDescription(),
                p.getStatus(), p.getPriority(), p.getStage(), p.getStartDate(), p.getDueDate(), p.getBudget(),
                m == null ? null : m.getId(), m == null ? null : m.getName(), progress, total, done, delayed,
                s == null ? null : s.getId(), s == null ? null : s.getName(), p.getLastReportDate());
    }

    public Project find(Long id) {
        Project p = projects.findByIdAndCompanyId(id, CurrentUser.companyId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        if (!canSee(p)) throw new ApiException(HttpStatus.NOT_FOUND, "Project not found");
        return p;
    }

    public List<Project> visibleProjects() {
        return projects.findByCompanyIdOrderByCreatedAtDesc(CurrentUser.companyId())
                .stream().filter(this::canSee).toList();
    }

    public List<ProjectDto> list(ProjectStatus status, String q) {
        String term = q == null ? "" : q.trim().toLowerCase();
        List<Project> found = visibleProjects().stream()
                .filter(p -> status == null || p.getStatus() == status)
                .filter(p -> term.isEmpty()
                        || p.getName().toLowerCase().contains(term)
                        || p.getCode().toLowerCase().contains(term)
                        || (p.getCustomerName() != null && p.getCustomerName().toLowerCase().contains(term)))
                .toList();
        return toDtos(found);
    }

    public ProjectDto get(Long id) { return toDto(find(id)); }

    private AppUser siteManager(Long id) {
        if (id == null) return null;
        AppUser u = users.findByIdAndCompanyId(id, CurrentUser.companyId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid site manager"));
        if (u.getRole() != Role.SITE_MANAGER || !u.isActive())
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected user is not an active Site Manager");
        return u;
    }

    private void apply(Project p, ProjectRequest r) {
        p.setName(r.name().trim());
        p.setCustomerName(r.customerName());
        p.setDescription(r.description());
        p.setPriority(r.priority());
        if (r.stage() != null) p.setStage(r.stage());
        p.setStartDate(r.startDate());
        p.setDueDate(r.dueDate());
        p.setBudget(r.budget());
        p.setSiteManager(siteManager(r.siteManagerId()));
    }

    private void notifyAssigned(Project p) {
        if (p.getSiteManager() != null)
            notifier.push(p.getCompanyId(), p.getSiteManager().getId(), p.getId(),
                    "New project assigned to you: " + p.getName() + " (due " + p.getDueDate() + ")");
    }

    @Transactional
    public ProjectDto create(ProjectRequest r) {
        Long cid = CurrentUser.companyId();
        subs.checkProjectLimit(cid);
        Project p = new Project();
        p.setCompanyId(cid);
        long n = projects.countByCompanyId(cid) + 1;
        String code = String.format("PRJ-%04d", n);
        while (projects.existsByCompanyIdAndCode(cid, code)) code = String.format("PRJ-%04d", ++n);
        p.setCode(code);
        p.setManager(users.findById(CurrentUser.get().userId()).orElse(null));
        apply(p, r);
        p = projects.save(p);
        log(p, "Project created" + (p.getSiteManager() != null ? " and assigned to " + p.getSiteManager().getName() : ""));
        notifyAssigned(p);
        return toDto(p);
    }

    @Transactional
    public ProjectDto update(Long id, ProjectRequest r) {
        subs.assertWritable(CurrentUser.companyId());
        Project p = find(id);
        ProjectStage before = p.getStage();
        Long oldSite = p.getSiteManager() == null ? null : p.getSiteManager().getId();
        apply(p, r);
        p = projects.save(p);
        if (before != p.getStage()) log(p, "Stage moved: " + before + " -> " + p.getStage());
        Long newSite = p.getSiteManager() == null ? null : p.getSiteManager().getId();
        if (newSite != null && !newSite.equals(oldSite)) {
            log(p, "Assigned to site manager " + p.getSiteManager().getName());
            notifyAssigned(p);
        }
        return toDto(p);
    }

    @Transactional
    public ProjectDto changeStatus(Long id, StatusRequest r) {
        subs.assertWritable(CurrentUser.companyId());
        Project p = find(id);
        ProjectStatus old = p.getStatus();
        p.setStatus(r.status());
        projects.save(p);
        String note = (r.note() == null || r.note().isBlank()) ? "" : " - " + r.note().trim();
        log(p, "Status changed: " + old + " -> " + r.status() + note);
        if (p.getSiteManager() != null)
            notifier.push(p.getCompanyId(), p.getSiteManager().getId(), p.getId(),
                    "Status of " + p.getName() + " changed to " + r.status());
        return toDto(p);
    }

    @Transactional
    public void delete(Long id) {
        Project p = find(id);
        tasks.deleteByProjectId(p.getId());
        logs.deleteByProjectId(p.getId());
        reports.findByProjectIdAndCompanyIdOrderByReportDateDescCreatedAtDesc(p.getId(), p.getCompanyId())
                .forEach(d -> files.deleteAll(p.getCompanyId(), photoList(d)));
        reports.deleteByProjectId(p.getId());
        attendanceRepo.deleteByProjectId(p.getId());
        projects.delete(p);
    }

    public void log(Project p, String message) {
        ProjectLog l = new ProjectLog();
        l.setCompanyId(p.getCompanyId());
        l.setProjectId(p.getId());
        l.setAuthor(CurrentUser.get().name());
        l.setMessage(message);
        l.setStatusAtTime(p.getStatus());
        logs.save(l);
    }

    public List<LogDto> logs(Long projectId) {
        Project p = find(projectId);
        return logs.findByProjectIdAndCompanyIdOrderByCreatedAtDesc(p.getId(), p.getCompanyId()).stream()
                .map(l -> new LogDto(l.getId(), l.getProjectId(), p.getName(), l.getAuthor(), l.getMessage(),
                        l.getStatusAtTime(), l.getCreatedAt())).toList();
    }

    @Transactional
    public LogDto addNote(Long projectId, NoteRequest r) {
        subs.assertWritable(CurrentUser.companyId());
        Project p = find(projectId);
        log(p, r.message().trim());
        return logs(projectId).get(0);
    }

    // ------------------------------------------------------------ daily reports
    private static ReportDto toDto(DailyReport d) {
        return new ReportDto(d.getId(), d.getProjectId(), d.getReportDate(), d.getAuthorName(), d.getWorkDone(),
                d.getProgressPercent(), d.getWorkersPresent(), d.getMaterialsUsed(), d.getIssues(),
                d.getStage(), d.getCreatedAt(), photoList(d));
    }

    private static List<String> photoList(DailyReport d) {
        String f = d.getPhotoFiles();
        return (f == null || f.isBlank()) ? List.of() : List.of(f.split(","));
    }

    public List<ReportDto> reports(Long projectId) {
        Project p = find(projectId);
        return reports.findByProjectIdAndCompanyIdOrderByReportDateDescCreatedAtDesc(p.getId(), p.getCompanyId())
                .stream().map(ProjectService::toDto).toList();
    }

    /** Site manager posts today's work. Updates project progress/stage and alerts the project manager. */
    @Transactional
    public ReportDto submitReport(Long projectId, ReportRequest r) {
        Long cid = CurrentUser.companyId();
        subs.assertWritable(cid);
        AuthPrincipal me = CurrentUser.get();
        Project p = find(projectId);
        if (p.getStatus() == ProjectStatus.COMPLETED || p.getStatus() == ProjectStatus.CANCELLED)
            throw new ApiException(HttpStatus.BAD_REQUEST, "This project is closed");
        String key = (r.clientKey() == null || r.clientKey().isBlank()) ? null : r.clientKey().trim();
        if (key != null) {
            var existing = reports.findFirstByProjectIdAndClientKey(p.getId(), key);
            if (existing.isPresent()) return toDto(existing.get());   // same form sent twice: no duplicate
        }

        DailyReport d = new DailyReport();
        d.setCompanyId(cid);
        d.setProjectId(p.getId());
        d.setReportDate(LocalDate.now());
        d.setAuthorId(me.userId());
        d.setAuthorName(me.name());
        d.setWorkDone(r.workDone().trim());
        d.setProgressPercent(r.progressPercent());
        d.setWorkersPresent(r.workersPresent());
        d.setMaterialsUsed(r.materialsUsed());
        d.setIssues(r.issues());
        d.setClientKey(key);
        if (r.photos() != null) {
            d.setPhotoFiles(r.photos().stream().filter(n -> files.exists(cid, n)).limit(6)
                    .collect(Collectors.joining(",")));
        }
        d.setStage(r.stage() != null ? r.stage() : p.getStage());
        d = reports.save(d);

        p.setReportedProgress(r.progressPercent());
        p.setLastReportDate(LocalDate.now());
        p.setStage(d.getStage());
        if (p.getStatus() == ProjectStatus.PLANNED) p.setStatus(ProjectStatus.IN_PROGRESS);
        projects.save(p);
        log(p, "Daily report (" + r.progressPercent() + "%): " + d.getWorkDone());

        boolean issue = r.issues() != null && !r.issues().isBlank();
        if (p.getManager() != null && !p.getManager().getId().equals(me.userId()))
            notifier.push(cid, p.getManager().getId(), p.getId(),
                    (issue ? "Issue reported on " : "Site update on ") + p.getName()
                            + " by " + me.name() + " (" + r.progressPercent() + "%)"
                            + (issue ? ": " + r.issues() : ""));
        return toDto(d);
    }
}
