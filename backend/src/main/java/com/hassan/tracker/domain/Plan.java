package com.hassan.tracker.domain;

public enum Plan {
    TRIAL(5, 10, 0),
    BASIC(15, 50, 999),
    PRO(100, 100000, 2999);

    private final int maxUsers;
    private final int maxProjects;
    private final int priceInr;

    Plan(int maxUsers, int maxProjects, int priceInr) {
        this.maxUsers = maxUsers;
        this.maxProjects = maxProjects;
        this.priceInr = priceInr;
    }
    public int getMaxUsers() { return maxUsers; }
    public int getMaxProjects() { return maxProjects; }
    public int getPriceInr() { return priceInr; }
}
