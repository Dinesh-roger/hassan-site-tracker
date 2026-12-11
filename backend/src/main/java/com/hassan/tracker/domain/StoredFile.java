package com.hassan.tracker.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

/** A photo kept in the database so it survives redeploys on hosts without a persistent disk. */
@Entity
@Table(name = "stored_files", indexes = @Index(name = "idx_files_company", columnList = "companyId"))
@Getter @Setter @NoArgsConstructor
public class StoredFile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long companyId;
    @Column(nullable = false, length = 60) private String name;
    @Column(nullable = false, length = 40) private String contentType;
    @Column(nullable = false, columnDefinition = "longblob") private byte[] data;
    private LocalDateTime createdAt = LocalDateTime.now();
}
