package com.hassan.tracker.config;

import com.hassan.tracker.domain.*;
import com.hassan.tracker.repo.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.LocalDate;

/** On first start creates ONLY: the company, 1 Manager and 2 Site Managers. No sample projects. */
@Component
@RequiredArgsConstructor
public class DemoDataSeeder implements CommandLineRunner {
    private final CompanyRepository companies;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    @Value("${app.seed-demo:false}") private boolean seed;
    @Value("${app.seed-password:Admin@123}") private String seedPassword;

    @Override
    public void run(String... args) {
        if (!seed || companies.count() > 0) return;
        if (seedPassword.length() < 8) throw new IllegalStateException("Set SEED_PASSWORD (min 8 characters) to create the first accounts");

        Company c = new Company();
        c.setName("Hassan Brothers Manufacturing");
        c.setPlan(Plan.PRO);
        c.setPlanExpiresAt(LocalDate.now().plusDays(365));
        c = companies.save(c);

        user(c, "Ibrahim (Manager)", "manager@hassanbrothers.com", Role.MANAGER);
        user(c, "Salim (Site Manager 1)", "site1@hassanbrothers.com", Role.SITE_MANAGER);
        user(c, "Imran (Site Manager 2)", "site2@hassanbrothers.com", Role.SITE_MANAGER);
    }

    private void user(Company c, String name, String email, Role role) {
        AppUser u = new AppUser();
        u.setCompanyId(c.getId());
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(seedPassword));
        u.setRole(role);
        users.save(u);
    }
}
