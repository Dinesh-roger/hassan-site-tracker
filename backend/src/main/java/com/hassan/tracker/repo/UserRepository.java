package com.hassan.tracker.repo;

import com.hassan.tracker.domain.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByEmail(String email);
    boolean existsByEmail(String email);
    List<AppUser> findByCompanyIdOrderByNameAsc(Long companyId);
    Optional<AppUser> findByIdAndCompanyId(Long id, Long companyId);
    long countByCompanyIdAndActiveTrue(Long companyId);
}
