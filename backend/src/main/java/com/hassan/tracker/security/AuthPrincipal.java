package com.hassan.tracker.security;

import com.hassan.tracker.domain.Role;

public record AuthPrincipal(Long userId, Long companyId, String email, String name, Role role) {}
