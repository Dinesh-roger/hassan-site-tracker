package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

/** Shop-floor worker (no login). Attendance is marked for these people by the Site Manager. */
@Entity
@Table(name = "workers", indexes = @Index(name = "idx_workers_company", columnList = "companyId"))
@Getter @Setter @NoArgsConstructor
public class Worker {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long companyId;
    @Column(nullable = false) private String name;
    private String trade;
    private int dailyWage;
    private boolean active = true;
    /** The Site Manager who owns (adds and manages) this worker. */
    private Long siteManagerId;
    private LocalDateTime createdAt = LocalDateTime.now();
}
