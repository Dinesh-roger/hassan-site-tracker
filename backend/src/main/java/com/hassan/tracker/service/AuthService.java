package com.hassan.tracker.service;

import com.hassan.tracker.domain.*;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.CompanyRepository;
import com.hassan.tracker.repo.UserRepository;
import com.hassan.tracker.security.JwtService;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final CompanyRepository companies;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    @Value("${app.registration-open:true}") private boolean registrationOpen;
    private final Map<String, Deque<Long>> failedLogins = new ConcurrentHashMap<>();

    public static UserDto toDto(AppUser u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive());
    }

    /** Self-service signup: creates a new tenant (company) with a 14-day trial and its first ADMIN. */
    @Transactional
    public AuthResponse register(RegisterRequest r) {
        if (!registrationOpen) throw new ApiException(HttpStatus.FORBIDDEN, "New company sign-up is closed");
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw new ApiException(HttpStatus.CONFLICT, "Email already registered");

        Company c = new Company();
        c.setName(r.companyName().trim());
        c.setPlan(Plan.TRIAL);
        c.setTrialEndsAt(LocalDate.now().plusDays(14));
        c = companies.save(c);

        AppUser u = new AppUser();
        u.setCompanyId(c.getId());
        u.setName(r.name().trim());
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(r.password()));
        u.setRole(Role.ADMIN);
        u = users.save(u);
        return new AuthResponse(jwt.generate(u), toDto(u), c.getName());
    }

    public void changePassword(ChangePasswordRequest r) {
        AppUser u = users.findById(CurrentUser.get().userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is wrong");
        u.setPasswordHash(encoder.encode(r.newPassword()));
        users.save(u);
    }

    /** 10 wrong passwords for one email within 15 minutes locks that email for the rest of the window. */
    public AuthResponse login(LoginRequest r) {
        String email = r.email().trim().toLowerCase();
        if (failedLogins.size() > 10_000) failedLogins.clear();
        Deque<Long> fails = failedLogins.computeIfAbsent(email, k -> new ArrayDeque<>());
        synchronized (fails) {
            long now = System.currentTimeMillis();
            while (!fails.isEmpty() && now - fails.peekFirst() > 900_000L) fails.pollFirst();
            if (fails.size() >= 10)
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many wrong attempts. Try again in 15 minutes.");
        }
        AppUser u = users.findByEmail(email)
                .filter(AppUser::isActive)
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElse(null);
        if (u == null) {
            synchronized (fails) { fails.addLast(System.currentTimeMillis()); }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        synchronized (fails) { fails.clear(); }
        Company c = companies.findById(u.getCompanyId()).orElseThrow();
        return new AuthResponse(jwt.generate(u), toDto(u), c.getName());
    }
}
