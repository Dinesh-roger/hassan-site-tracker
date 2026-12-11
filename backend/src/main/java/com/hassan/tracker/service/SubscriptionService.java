package com.hassan.tracker.service;

import com.hassan.tracker.domain.Company;
import com.hassan.tracker.domain.Plan;
import com.hassan.tracker.dto.Dtos.SubscriptionDto;
import com.hassan.tracker.repo.CompanyRepository;
import com.hassan.tracker.repo.ProjectRepository;
import com.hassan.tracker.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class SubscriptionService {
    private final CompanyRepository companies;
    private final UserRepository users;
    private final ProjectRepository projects;
    @Value("${app.demo-billing:true}") private boolean demoBilling;

    public Company company(Long companyId) {
        return companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Company not found"));
    }

    private boolean isExpired(Company c) {
        LocalDate end = c.getPlan() == Plan.TRIAL ? c.getTrialEndsAt() : c.getPlanExpiresAt();
        return end != null && end.isBefore(LocalDate.now());
    }

    /** Blocks write operations once the trial / paid period has ended. */
    public void assertWritable(Long companyId) {
        if (isExpired(company(companyId))) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED,
                    "Your plan has expired. Please upgrade to continue.");
        }
    }

    public void checkProjectLimit(Long companyId) {
        assertWritable(companyId);
        Plan plan = company(companyId).getPlan();
        if (projects.countByCompanyId(companyId) >= plan.getMaxProjects()) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED,
                    "Project limit reached for " + plan + " plan. Please upgrade.");
        }
    }

    public void checkUserLimit(Long companyId) {
        assertWritable(companyId);
        Plan plan = company(companyId).getPlan();
        if (users.countByCompanyIdAndActiveTrue(companyId) >= plan.getMaxUsers()) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED,
                    "User limit reached for " + plan + " plan. Please upgrade.");
        }
    }

    public SubscriptionDto get(Long companyId) {
        Company c = company(companyId);
        Plan p = c.getPlan();
        return new SubscriptionDto(p, c.getTrialEndsAt(), c.getPlanExpiresAt(), isExpired(c),
                p.getMaxUsers(), p.getMaxProjects(),
                users.countByCompanyIdAndActiveTrue(companyId), projects.countByCompanyId(companyId),
                p.getPriceInr());
    }

    /**
     * DEMO upgrade: no real payment. To go live, create a Razorpay order here, verify the payment
     * signature in a webhook, and only then call this logic.
     */
    public SubscriptionDto upgrade(Long companyId, Plan plan) {
        if (!demoBilling)
            throw new ApiException(HttpStatus.FORBIDDEN, "Online payment is not enabled yet. Ask the owner to change the plan.");
        if (plan == Plan.TRIAL) throw new ApiException(HttpStatus.BAD_REQUEST, "Choose BASIC or PRO");
        Company c = company(companyId);
        c.setPlan(plan);
        c.setPlanExpiresAt(LocalDate.now().plusDays(30));
        companies.save(c);
        return get(companyId);
    }
}
