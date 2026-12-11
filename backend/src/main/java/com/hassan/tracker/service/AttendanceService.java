package com.hassan.tracker.service;

import com.hassan.tracker.domain.*;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.AttendanceRepository;
import com.hassan.tracker.repo.WorkerRepository;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {
    private final AttendanceRepository attendance;
    private final WorkerRepository workers;
    private final ProjectService projects;
    private final SubscriptionService subs;

    /** All active workers with their status for one day (null status = not marked yet). */
    public List<AttendanceRow> day(Long projectId, LocalDate date) {
        Project p = projects.find(projectId);
        LocalDate d = date == null ? LocalDate.now() : date;
        Map<Long, AttendanceStatus> marked = new HashMap<>();
        attendance.findByProjectIdAndCompanyIdAndAttendanceDate(p.getId(), p.getCompanyId(), d)
                .forEach(a -> marked.put(a.getWorkerId(), a.getStatus()));
        AppUser site = p.getSiteManager();
        if (site == null) return List.of();
        return workers.findByCompanyIdAndSiteManagerIdAndActiveTrueOrderByNameAsc(p.getCompanyId(), site.getId()).stream()
                .map(w -> new AttendanceRow(w.getId(), w.getName(), w.getTrade(), marked.get(w.getId())))
                .toList();
    }

    @Transactional
    public void save(Long projectId, AttendanceSaveRequest r) {
        Long cid = CurrentUser.companyId();
        subs.assertWritable(cid);
        Project p = projects.find(projectId);
        LocalDate d = r.date() == null ? LocalDate.now() : r.date();
        if (d.isAfter(LocalDate.now()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot mark attendance for a future date");
        for (AttendanceEntry en : r.entries()) {
            Worker w = workers.findByIdAndCompanyId(en.workerId(), cid)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid worker"));
            if (p.getSiteManager() == null || !p.getSiteManager().getId().equals(w.getSiteManagerId()))
                throw new ApiException(HttpStatus.BAD_REQUEST, "This worker does not belong to this project's site");
            Attendance a = attendance.findFirstByProjectIdAndWorkerIdAndAttendanceDate(p.getId(), en.workerId(), d)
                    .orElseGet(Attendance::new);
            a.setCompanyId(cid);
            a.setProjectId(p.getId());
            a.setWorkerId(en.workerId());
            a.setAttendanceDate(d);
            a.setStatus(en.status());
            a.setMarkedBy(CurrentUser.get().name());
            attendance.save(a);
        }
    }

    /** Per-worker totals for the whole project, with estimated wages (half day = 50%). */
    public List<AttendanceSummaryRow> summary(Long projectId) {
        Project p = projects.find(projectId);
        Map<Long, List<Attendance>> byWorker = attendance.findByProjectIdAndCompanyId(p.getId(), p.getCompanyId())
                .stream().collect(Collectors.groupingBy(Attendance::getWorkerId));
        List<AttendanceSummaryRow> rows = new ArrayList<>();
        for (Worker w : workers.findByCompanyIdOrderByNameAsc(p.getCompanyId())) {
            List<Attendance> list = byWorker.get(w.getId());
            if (list == null) continue;
            long present = list.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
            long half = list.stream().filter(a -> a.getStatus() == AttendanceStatus.HALF_DAY).count();
            long absent = list.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
            long wage = Math.round(w.getDailyWage() * (present + 0.5 * half));
            rows.add(new AttendanceSummaryRow(w.getId(), w.getName(), w.getTrade(), w.getDailyWage(),
                    present, half, absent, wage));
        }
        return rows;
    }
}
