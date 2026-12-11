package com.hassan.tracker.repo;

import com.hassan.tracker.domain.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByProjectIdAndCompanyIdAndAttendanceDate(Long projectId, Long companyId, LocalDate date);
    List<Attendance> findByCompanyIdAndAttendanceDate(Long companyId, LocalDate date);
    List<Attendance> findByProjectIdAndCompanyId(Long projectId, Long companyId);
    Optional<Attendance> findFirstByProjectIdAndWorkerIdAndAttendanceDate(Long projectId, Long workerId, LocalDate date);
    void deleteByProjectId(Long projectId);
}
