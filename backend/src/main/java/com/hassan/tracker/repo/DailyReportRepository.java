package com.hassan.tracker.repo;

import com.hassan.tracker.domain.DailyReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DailyReportRepository extends JpaRepository<DailyReport, Long> {
    List<DailyReport> findByProjectIdAndCompanyIdOrderByReportDateDescCreatedAtDesc(Long projectId, Long companyId);
    Optional<DailyReport> findFirstByProjectIdAndClientKey(Long projectId, String clientKey);
    void deleteByProjectId(Long projectId);
}
