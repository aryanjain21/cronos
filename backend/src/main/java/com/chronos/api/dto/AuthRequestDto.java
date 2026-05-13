package com.chronos.api.dto;

import lombok.*;

/**
 * DTO for user authentication request
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthRequestDto {
    private String username;
    private String password;
}

