package com.hassan.tracker.service;

import com.hassan.tracker.domain.StoredFile;
import com.hassan.tracker.repo.StoredFileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/** Photos are stored in MySQL, always scoped by companyId. */
@Service
@RequiredArgsConstructor
public class FileStorageService {
    private static final Pattern NAME = Pattern.compile("[a-f0-9\\-]{36}\\.(jpg|png|webp)");
    private final StoredFileRepository repo;

    public String save(Long companyId, MultipartFile f) throws IOException {
        String type = f.getContentType() == null ? "" : f.getContentType();
        String ext;
        switch (type) {
            case "image/jpeg": ext = "jpg"; break;
            case "image/png": ext = "png"; break;
            case "image/webp": ext = "webp"; break;
            default: throw new ApiException(HttpStatus.BAD_REQUEST, "Only JPG, PNG or WEBP images are allowed");
        }
        StoredFile s = new StoredFile();
        s.setCompanyId(companyId);
        s.setName(UUID.randomUUID() + "." + ext);
        s.setContentType(type);
        s.setData(f.getBytes());
        repo.save(s);
        return s.getName();
    }

    public boolean exists(Long companyId, String name) {
        return name != null && NAME.matcher(name).matches() && repo.existsByCompanyIdAndName(companyId, name);
    }

    @Transactional
    public void deleteAll(Long companyId, List<String> names) {
        if (!names.isEmpty()) repo.deleteByCompanyIdAndNameIn(companyId, names);
    }

    public Resource load(Long companyId, String name) {
        if (name == null || !NAME.matcher(name).matches()) throw new ApiException(HttpStatus.NOT_FOUND, "File not found");
        StoredFile s = repo.findByCompanyIdAndName(companyId, name)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "File not found"));
        return new ByteArrayResource(s.getData());
    }
}
