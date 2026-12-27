package com.fintech.engine.dto;

import com.fintech.engine.model.entity.SavingsVault;
import com.fintech.engine.model.enums.VaultStatus;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record VaultResponse(
    UUID id,
    UUID sourceAccountId,
    String sourceAccountNumber,
    UUID vaultAccountId,
    String vaultAccountNumber,
    String name,
    String currency,
    BigDecimal targetAmount,
    BigDecimal currentBalance,
    double progressPercent,
    LocalDate targetDate,
    VaultStatus status,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt
) {
    public static VaultResponse from(SavingsVault vault, BigDecimal currentBalance) {
        BigDecimal safeBalance = currentBalance != null ? currentBalance : BigDecimal.ZERO;
        double progress = 0.0;
        if (vault.getTargetAmount() != null && vault.getTargetAmount().compareTo(BigDecimal.ZERO) > 0) {
            progress = safeBalance
                    .multiply(BigDecimal.valueOf(100))
                    .divide(vault.getTargetAmount(), 2, RoundingMode.HALF_UP)
                    .min(BigDecimal.valueOf(100))
                    .doubleValue();
        }
        return new VaultResponse(
                vault.getId(),
                vault.getSourceAccount().getId(),
                vault.getSourceAccount().getAccountNumber(),
                vault.getVaultAccount().getId(),
                vault.getVaultAccount().getAccountNumber(),
                vault.getName(),
                vault.getCurrency(),
                vault.getTargetAmount(),
                safeBalance,
                progress,
                vault.getTargetDate(),
                vault.getStatus(),
                vault.getCreatedAt(),
                vault.getUpdatedAt()
        );
    }
}
