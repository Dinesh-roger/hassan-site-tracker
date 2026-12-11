package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;

@Entity
@Table(name = "attendance", indexes = {
        @Index(name = "idx_att_company", columnList = "companyId"),
        @Index(name = "idx_att_project", columnList = "projectId"),
        @Index(name = "idx_att_project_date", columnList = "projectId,attendanceDate")})
@Getter @Setter @NoArgsConstructor
public class Attendance {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long companyId;
    @Column(nullable = false) private Long projectId;
    @Column(nullable = false) private Long workerId;
    @Column(nullable = false) private LocalDate attendanceDate;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12, columnDefinition = "varchar(12)")
    private AttendanceStatus status;
    private String markedBy;
}
