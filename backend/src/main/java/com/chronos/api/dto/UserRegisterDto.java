package com.chronos.api.dto;

import lombok.*;

/**
 * DTO for user registration request
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserRegisterDto {
    private String username;
    private String email;
    private String password;
}

