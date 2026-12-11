package com.hassan.tracker.security;

import org.springframework.security.core.context.SecurityContextHolder;

/** Gives services the logged-in user. companyId from here is what isolates tenant data. */
public final class CurrentUser {
    private CurrentUser() {}
    public static AuthPrincipal get() {
        return (AuthPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }
    public static Long companyId() { return get().companyId(); }
}
