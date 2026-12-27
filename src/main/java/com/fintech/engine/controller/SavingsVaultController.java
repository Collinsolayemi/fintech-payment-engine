package com.fintech.engine.controller;

import com.fintech.engine.dto.CreateVaultRequest;
import com.fintech.engine.dto.VaultResponse;
import com.fintech.engine.dto.VaultTransactionRequest;
import com.fintech.engine.service.SavingsVaultService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/vaults")
@Tag(name = "Savings Vaults", description = "Create goal-based savings vaults, deposit, withdraw, lock/unlock, and close")
public class SavingsVaultController {

    private final SavingsVaultService savingsVaultService;

    public SavingsVaultController(SavingsVaultService savingsVaultService) {
        this.savingsVaultService = savingsVaultService;
    }

    @PostMapping
    @Operation(summary = "Create a new savings vault linked to a customer wallet")
    public ResponseEntity<VaultResponse> create(
            Authentication authentication,
            @Valid @RequestBody CreateVaultRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savingsVaultService.create(authentication.getName(), request));
    }

    @GetMapping
    @Operation(summary = "List all savings vaults for the authenticated user")
    public List<VaultResponse> list(Authentication authentication) {
        return savingsVaultService.list(authentication.getName());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get details and live balance of a savings vault")
    public VaultResponse get(Authentication authentication, @PathVariable UUID id) {
        return savingsVaultService.get(authentication.getName(), id);
    }

    @PostMapping("/{id}/deposit")
    @Operation(summary = "Move funds from a wallet into a savings vault")
    public VaultResponse deposit(
            Authentication authentication,
            @PathVariable UUID id,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody VaultTransactionRequest request
    ) {
        return savingsVaultService.deposit(authentication.getName(), id, request, idempotencyKey);
    }

    @PostMapping("/{id}/withdraw")
    @Operation(summary = "Withdraw funds from an unlocked savings vault back to a wallet")
    public VaultResponse withdraw(
            Authentication authentication,
            @PathVariable UUID id,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody VaultTransactionRequest request
    ) {
        return savingsVaultService.withdraw(authentication.getName(), id, request, idempotencyKey);
    }

    @PostMapping("/{id}/toggle-lock")
    @Operation(summary = "Lock or unlock a savings vault")
    public VaultResponse toggleLock(Authentication authentication, @PathVariable UUID id) {
        return savingsVaultService.toggleLock(authentication.getName(), id);
    }

    @PostMapping("/{id}/close")
    @Operation(summary = "Close a savings vault and sweep any remaining balance to the source wallet")
    public VaultResponse close(
            Authentication authentication,
            @PathVariable UUID id,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey
    ) {
        return savingsVaultService.close(authentication.getName(), id, idempotencyKey);
    }
}
