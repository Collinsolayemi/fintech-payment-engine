package com.fintech.engine.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CreateVaultRequest(
    @NotNull(message = "Source account ID is required")
    UUID sourceAccountId,

    @NotBlank(message = "Vault name is required")
    @Size(max = 100, message = "Vault name must not exceed 100 characters")
    String name,

    @NotNull(message = "Target amount is required")
    @DecimalMin(value = "1.00", message = "Target amount must be at least 1.00")
    BigDecimal targetAmount,

    LocalDate targetDate
) {
}
