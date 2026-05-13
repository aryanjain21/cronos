package com.chronos.security;

/**
 * Custom authentication details that includes userId from JWT token
 */
public class JwtAuthDetails {
    
    private final Long userId;

    public JwtAuthDetails(Long userId) {
        this.userId = userId;
    }

    public Long getUserId() {
        return userId;
    }
}
