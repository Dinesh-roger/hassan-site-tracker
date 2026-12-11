package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "projects", indexes = @Index(name = "idx_projects_company", columnList = "companyId"))
@Getter @Setter @NoArgsConstructor
public class Project {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long companyId;

    @Column(nullable = false, length = 30)
    private String code;

    @Column(nullable = false)
    private String name;

    private String customerName;

    @Column(length = 2000)
    private String description;

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private ProjectStatus status = ProjectStatus.PLANNED;

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private Priority priority = Priority.MEDIUM;

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private ProjectStage stage = ProjectStage.DESIGN;

    private LocalDate startDate;
    private LocalDate dueDate;

    @Column(precision = 14, scale = 2)
    private BigDecimal budget;

    @ManyToOne
    @JoinColumn(name = "manager_id")
    private AppUser manager;

    /** Site manager assigned by the project manager; only he/she posts the daily updates. */
    @ManyToOne
    @JoinColumn(name = "site_manager_id")
    private AppUser siteManager;

    private Integer reportedProgress;
    private LocalDate lastReportDate;

    @Version
    @Column(columnDefinition = "bigint default 0")
    private Long version;

    private LocalDateTime createdAt = LocalDateTime.now();
}
