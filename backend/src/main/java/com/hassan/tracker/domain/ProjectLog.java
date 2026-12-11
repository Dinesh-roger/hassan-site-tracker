package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

/** Timeline entry: status changes and progress notes for a project. */
@Entity
@Table(name = "project_logs", indexes = {
        @Index(name = "idx_logs_company", columnList = "companyId"),
        @Index(name = "idx_logs_project", columnList = "projectId")})
@Getter @Setter @NoArgsConstructor
public class ProjectLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long companyId;

    @Column(nullable = false)
    private Long projectId;

    private String author;

    @Column(length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    private ProjectStatus statusAtTime;

    private LocalDateTime createdAt = LocalDateTime.now();
}
