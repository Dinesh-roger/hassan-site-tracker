package com.hassan.tracker.repo;

import com.hassan.tracker.domain.Company;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, Long> {}
