package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Day-to-day site update posted by the Site Manager. */
@Entity
@Table(name = "daily_reports", indexes = {
        @Index(name = "idx_reports_company", columnList = "companyId"),
        @Index(name = "idx_reports_project", columnList = "projectId"),
        @Index(name = "idx_reports_project_date", columnList = "projectId,reportDate")})
@Getter @Setter @NoArgsConstructor
public class DailyReport {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long companyId;
    @Column(nullable = false) private Long projectId;
    @Column(nullable = false) private LocalDate reportDate;
    private Long authorId;
    private String authorName;
    @Column(length = 1500) private String workDone;
    private int progressPercent;
    private int workersPresent;
    @Column(length = 500) private String materialsUsed;
    @Column(length = 1000) private String issues;
    @Enumerated(EnumType.STRING) private ProjectStage stage;
    @Column(length = 40) private String clientKey; // makes a double-tap / retried submit harmless
    @Column(length = 1000) private String photoFiles; // comma-separated stored file names
    private LocalDateTime createdAt = LocalDateTime.now();
}
