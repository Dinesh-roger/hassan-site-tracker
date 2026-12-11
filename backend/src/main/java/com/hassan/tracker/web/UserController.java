package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService users;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public List<UserDto> list() { return users.list(); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public UserDto create(@Valid @RequestBody CreateUserRequest r) { return users.create(r); }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public UserDto setActive(@PathVariable Long id, @RequestParam boolean value) {
        return users.setActive(id, value);
    }
}
