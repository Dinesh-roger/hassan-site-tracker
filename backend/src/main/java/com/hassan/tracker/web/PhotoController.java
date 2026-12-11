package com.hassan.tracker.web;

import com.hassan.tracker.security.CurrentUser;
import com.hassan.tracker.service.ApiException;
import com.hassan.tracker.service.FileStorageService;
import com.hassan.tracker.service.ProjectService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PhotoController {
    private final FileStorageService storage;
    private final ProjectService projects;

    /** Step 1 of a report with photos: upload, get stored names, then send names in the report. */
    @PostMapping(value = "/projects/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('SITE_MANAGER')")
    public List<String> upload(@PathVariable Long id, @RequestParam("files") List<MultipartFile> files)
            throws IOException {
        projects.find(id); // site manager must own this project
        if (files.size() > 6) throw new ApiException(HttpStatus.BAD_REQUEST, "Maximum 6 photos per report");
        List<String> names = new ArrayList<>();
        for (MultipartFile f : files) names.add(storage.save(CurrentUser.companyId(), f));
        return names;
    }

    @GetMapping("/files/{name:.+}")
    public ResponseEntity<Resource> file(@PathVariable String name) {
        Resource r = storage.load(CurrentUser.companyId(), name);
        MediaType type = name.endsWith(".png") ? MediaType.IMAGE_PNG
                : name.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(type)
                .cacheControl(CacheControl.maxAge(Duration.ofHours(12)).cachePrivate()).body(r);
    }
}
