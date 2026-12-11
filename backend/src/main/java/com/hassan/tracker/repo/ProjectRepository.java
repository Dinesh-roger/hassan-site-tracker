package com.hassan.tracker.repo;

import com.hassan.tracker.domain.Project;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    @EntityGraph(attributePaths = {"manager", "siteManager"})
    List<Project> findByCompanyIdOrderByCreatedAtDesc(Long companyId);
    Optional<Project> findByIdAndCompanyId(Long id, Long companyId);
    long countByCompanyId(Long companyId);
    boolean existsByCompanyIdAndCode(Long companyId, String code);
}
