package com.hassan.tracker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import java.util.TimeZone;

@SpringBootApplication
@EnableScheduling
public class TrackerApplication {
    public static void main(String[] args) {
        // Railway/Docker run in UTC. "Today's report" must follow the factory's clock, not the server's.
        TimeZone.setDefault(TimeZone.getTimeZone(System.getenv().getOrDefault("APP_TIMEZONE", "Asia/Kolkata")));
        SpringApplication.run(TrackerApplication.class, args);
    }
}
