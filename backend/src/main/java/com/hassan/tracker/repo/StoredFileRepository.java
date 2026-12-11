package com.hassan.tracker.repo;

import com.hassan.tracker.domain.StoredFile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.Optional;

public interface StoredFileRepository extends JpaRepository<StoredFile, Long> {
    boolean existsByCompanyIdAndName(Long companyId, String name);
    void deleteByCompanyIdAndNameIn(Long companyId, Collection<String> names);
    Optional<StoredFile> findByCompanyIdAndName(Long companyId, String name);
}
