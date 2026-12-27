package com.fintech.engine.service;

import com.fintech.engine.dto.CreateVaultRequest;
import com.fintech.engine.dto.VaultResponse;
import com.fintech.engine.dto.VaultTransactionRequest;

import java.util.List;
import java.util.UUID;

public interface SavingsVaultService {

    VaultResponse create(String userEmail, CreateVaultRequest request);

    List<VaultResponse> list(String userEmail);

    VaultResponse get(String userEmail, UUID vaultId);

    VaultResponse deposit(String userEmail, UUID vaultId, VaultTransactionRequest request, String idempotencyKey);

    VaultResponse withdraw(String userEmail, UUID vaultId, VaultTransactionRequest request, String idempotencyKey);

    VaultResponse toggleLock(String userEmail, UUID vaultId);

    VaultResponse close(String userEmail, UUID vaultId, String idempotencyKey);
}
