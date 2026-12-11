package com.hassan.tracker.service;

import com.hassan.tracker.domain.AppUser;
import com.hassan.tracker.domain.Role;
import com.hassan.tracker.security.AuthPrincipal;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.UserRepository;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final SubscriptionService subs;

    public List<UserDto> list() {
        return users.findByCompanyIdOrderByNameAsc(CurrentUser.companyId())
                .stream().map(AuthService::toDto).toList();
    }

    public UserDto create(CreateUserRequest r) {
        AuthPrincipal me = CurrentUser.get();
        if (me.role() == Role.MANAGER && r.role() != Role.SITE_MANAGER)
            throw new ApiException(HttpStatus.FORBIDDEN, "Managers can add site managers only");
        Long cid = CurrentUser.companyId();
        subs.checkUserLimit(cid);
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        AppUser u = new AppUser();
        u.setCompanyId(cid);
        u.setName(r.name().trim());
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(r.password()));
        u.setRole(r.role());
        return AuthService.toDto(users.save(u));
    }

    public UserDto setActive(Long id, boolean active) {
        Long cid = CurrentUser.companyId();
        if (id.equals(CurrentUser.get().userId()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot deactivate yourself");
        AppUser u = users.findByIdAndCompanyId(id, cid)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (CurrentUser.get().role() == Role.MANAGER && u.getRole() != Role.SITE_MANAGER)
            throw new ApiException(HttpStatus.FORBIDDEN, "Managers can change site managers only");
        if (active) subs.checkUserLimit(cid);
        u.setActive(active);
        return AuthService.toDto(users.save(u));
    }
}
