package com.marketplace.job;

public record FreelancerMatchDTO(
        Long freelancerId,
        String name,
        String email,
        int score,
        String explanation
) {}
