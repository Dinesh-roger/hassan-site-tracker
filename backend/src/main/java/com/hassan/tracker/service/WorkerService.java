package com.hassan.tracker.service;

import com.hassan.tracker.domain.AppUser;
import com.hassan.tracker.domain.Role;
import com.hassan.tracker.domain.Worker;
import com.hassan.tracker.dto.Dtos.*;
import com.hassan.tracker.repo.UserRepository;
import com.hassan.tracker.repo.WorkerRepository;
import com.hassan.tracker.security.AuthPrincipal;
import com.hassan.tracker.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Workers belong to one Site Manager. A site manager sees and edits only his own people. */
@Service
@RequiredArgsConstructor
public class WorkerService {
    private final WorkerRepository workers;
    private final UserRepository users;
    private final SubscriptionService subs;

    private static WorkerDto toDto(Worker w, Map<Long, String> names) {
        Long sm = w.getSiteManagerId();
        return new WorkerDto(w.getId(), w.getName(), w.getTrade(), w.getDailyWage(), w.isActive(),
                sm, sm == null ? null : names.get(sm));
    }

    public List<WorkerDto> list() {
        AuthPrincipal me = CurrentUser.get();
        Long cid = me.companyId();
        List<Worker> list = me.role() == Role.SITE_MANAGER
                ? workers.findByCompanyIdAndSiteManagerIdOrderByNameAsc(cid, me.userId())
                : workers.findByCompanyIdOrderByNameAsc(cid);
        Map<Long, String> names = users.findByCompanyIdOrderByNameAsc(cid).stream()
                .collect(Collectors.toMap(AppUser::getId, AppUser::getName));
        return list.stream().filter(w -> w.getSiteManagerId() != null).map(w -> toDto(w, names)).toList();
    }

    public WorkerDto create(WorkerRequest r) {
        AuthPrincipal me = CurrentUser.get();
        subs.assertWritable(me.companyId());
        Worker w = new Worker();
        w.setCompanyId(me.companyId());
        w.setSiteManagerId(me.userId());
        w.setName(r.name().trim());
        w.setTrade(r.trade());
        w.setDailyWage(r.dailyWage());
        w = workers.save(w);
        return toDto(w, Map.of(me.userId(), me.name()));
    }

    public WorkerDto setActive(Long id, boolean active) {
        AuthPrincipal me = CurrentUser.get();
        Worker w = workers.findByIdAndCompanyId(id, me.companyId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Worker not found"));
        if (me.role() == Role.SITE_MANAGER && !me.userId().equals(w.getSiteManagerId()))
            throw new ApiException(HttpStatus.NOT_FOUND, "Worker not found");
        w.setActive(active);
        w = workers.save(w);
        Map<Long, String> names = users.findByCompanyIdOrderByNameAsc(me.companyId()).stream()
                .collect(Collectors.toMap(AppUser::getId, AppUser::getName));
        return toDto(w, names);
    }
}
