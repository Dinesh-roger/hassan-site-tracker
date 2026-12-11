package com.hassan.tracker.repo;

import com.hassan.tracker.domain.Worker;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WorkerRepository extends JpaRepository<Worker, Long> {
    List<Worker> findByCompanyIdOrderByNameAsc(Long companyId);
    List<Worker> findByCompanyIdAndActiveTrueOrderByNameAsc(Long companyId);
    List<Worker> findByCompanyIdAndSiteManagerIdOrderByNameAsc(Long companyId, Long siteManagerId);
    List<Worker> findByCompanyIdAndSiteManagerIdAndActiveTrueOrderByNameAsc(Long companyId, Long siteManagerId);
    Optional<Worker> findByIdAndCompanyId(Long id, Long companyId);
}
