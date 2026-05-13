package com.chronos.api.dto;

import lombok.*;

/**
 * DTO for authentication response with JWT token
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponseDto {
    private String token;
    private String username;
    private String email;
    private Long userId;
}

