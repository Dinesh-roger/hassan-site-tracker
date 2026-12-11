package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** A Company is one tenant (customer) of the SaaS. e.g. "Hassan Brothers Manufacturing". */
@Entity
@Table(name = "companies")
@Getter @Setter @NoArgsConstructor
public class Company {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Plan plan = Plan.TRIAL;

    private LocalDate trialEndsAt;
    private LocalDate planExpiresAt;
    private boolean active = true;
    private LocalDateTime createdAt = LocalDateTime.now();
}
