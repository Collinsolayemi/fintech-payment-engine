package com.fintech.engine.service.impl;

import com.fintech.engine.dto.CreateVaultRequest;
import com.fintech.engine.dto.TransferRequest;
import com.fintech.engine.dto.VaultResponse;
import com.fintech.engine.dto.VaultTransactionRequest;
import com.fintech.engine.exception.AccountNotFoundException;
import com.fintech.engine.exception.InvalidAmountException;
import com.fintech.engine.exception.UnauthorizedAccountAccessException;
import com.fintech.engine.model.entity.Account;
import com.fintech.engine.model.entity.SavingsVault;
import com.fintech.engine.model.entity.User;
import com.fintech.engine.model.enums.AccountStatus;
import com.fintech.engine.model.enums.AccountType;
import com.fintech.engine.model.enums.VaultStatus;
import com.fintech.engine.repository.AccountRepository;
import com.fintech.engine.repository.SavingsVaultRepository;
import com.fintech.engine.repository.UserRepository;
import com.fintech.engine.service.AccountService;
import com.fintech.engine.service.SavingsVaultService;
import com.fintech.engine.service.TransferService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class SavingsVaultServiceImpl implements SavingsVaultService {

    private static final Logger log = LoggerFactory.getLogger(SavingsVaultServiceImpl.class);

    private final SavingsVaultRepository vaultRepository;
    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final AccountService accountService;
    private final TransferService transferService;
    private final SecureRandom secureRandom = new SecureRandom();

    public SavingsVaultServiceImpl(
            SavingsVaultRepository vaultRepository,
            UserRepository userRepository,
            AccountRepository accountRepository,
            AccountService accountService,
            TransferService transferService
    ) {
        this.vaultRepository = vaultRepository;
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.accountService = accountService;
        this.transferService = transferService;
    }

    @Override
    public VaultResponse create(String userEmail, CreateVaultRequest request) {
        User user = resolveUser(userEmail);

        Account sourceAccount = accountRepository.findById(request.sourceAccountId())
                .orElseThrow(() -> new AccountNotFoundException(request.sourceAccountId()));
        verifyAccountOwnership(sourceAccount, user, userEmail);

        if (sourceAccount.getType() != AccountType.LIABILITY || sourceAccount.getStatus() != AccountStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source account must be an ACTIVE customer wallet");
        }
        if (request.targetAmount().compareTo(BigDecimal.ONE) < 0) {
            throw new InvalidAmountException(request.targetAmount());
        }
        if (request.targetDate() != null && request.targetDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Target date cannot be in the past");
        }

        String vaultName = request.name().trim();
        Account vaultAccount = new Account(
                user,
                generateVaultAccountNumber(),
                "Vault: " + vaultName,
                AccountType.LIABILITY,
                sourceAccount.getCurrency()
        );
        Account savedVaultAccount = accountRepository.save(vaultAccount);

        SavingsVault vault = new SavingsVault();
        vault.setUser(user);
        vault.setSourceAccount(sourceAccount);
        vault.setVaultAccount(savedVaultAccount);
        vault.setName(vaultName);
        vault.setCurrency(sourceAccount.getCurrency());
        vault.setTargetAmount(request.targetAmount());
        vault.setTargetDate(request.targetDate());
        vault.setStatus(VaultStatus.ACTIVE);

        SavingsVault savedVault = vaultRepository.save(vault);
        log.info("Created savings vault {} ({} {}) for {}", savedVault.getId(), savedVault.getTargetAmount(), savedVault.getCurrency(), userEmail);
        return VaultResponse.from(savedVault, BigDecimal.ZERO);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VaultResponse> list(String userEmail) {
        User user = resolveUser(userEmail);
        return vaultRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(vault -> VaultResponse.from(vault, getVaultBalance(vault)))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public VaultResponse get(String userEmail, UUID vaultId) {
        User user = resolveUser(userEmail);
        SavingsVault vault = resolveOwnedVault(vaultId, user, userEmail);
        return VaultResponse.from(vault, getVaultBalance(vault));
    }

    @Override
    public VaultResponse deposit(String userEmail, UUID vaultId, VaultTransactionRequest request, String idempotencyKey) {
        User user = resolveUser(userEmail);
        SavingsVault vault = resolveOwnedVault(vaultId, user, userEmail);

        if (vault.getStatus() == VaultStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot deposit into a closed vault");
        }
        if (request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidAmountException(request.amount());
        }

        UUID sourceId = request.accountId() != null ? request.accountId() : vault.getSourceAccount().getId();
        Account sourceAccount = accountRepository.findById(sourceId)
                .orElseThrow(() -> new AccountNotFoundException(sourceId));
        verifyAccountOwnership(sourceAccount, user, userEmail);

        String resolvedKey = resolveIdempotencyKey(idempotencyKey, "vault-deposit-" + vaultId + "-" + UUID.randomUUID());
        transferService.transfer(
                new TransferRequest(
                        sourceAccount.getId(),
                        vault.getVaultAccount().getId(),
                        request.amount(),
                        BigDecimal.ZERO,
                        vault.getCurrency(),
                        "Vault deposit: " + vault.getName()
                ),
                resolvedKey,
                userEmail
        );

        BigDecimal newBalance = getVaultBalance(vault);
        if (vault.getStatus() == VaultStatus.ACTIVE && newBalance.compareTo(vault.getTargetAmount()) >= 0) {
            vault.setStatus(VaultStatus.COMPLETED);
            vault = vaultRepository.save(vault);
        }

        return VaultResponse.from(vault, newBalance);
    }

    @Override
    public VaultResponse withdraw(String userEmail, UUID vaultId, VaultTransactionRequest request, String idempotencyKey) {
        User user = resolveUser(userEmail);
        SavingsVault vault = resolveOwnedVault(vaultId, user, userEmail);

        if (vault.getStatus() == VaultStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vault is already closed");
        }
        if (vault.getStatus() == VaultStatus.LOCKED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vault is locked. Unlock it before withdrawing.");
        }
        if (request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidAmountException(request.amount());
        }

        UUID destinationId = request.accountId() != null ? request.accountId() : vault.getSourceAccount().getId();
        Account destinationAccount = accountRepository.findById(destinationId)
                .orElseThrow(() -> new AccountNotFoundException(destinationId));
        verifyAccountOwnership(destinationAccount, user, userEmail);

        String resolvedKey = resolveIdempotencyKey(idempotencyKey, "vault-withdraw-" + vaultId + "-" + UUID.randomUUID());
        transferService.transfer(
                new TransferRequest(
                        vault.getVaultAccount().getId(),
                        destinationAccount.getId(),
                        request.amount(),
                        BigDecimal.ZERO,
                        vault.getCurrency(),
                        "Vault withdrawal: " + vault.getName()
                ),
                resolvedKey,
                userEmail
        );

        BigDecimal newBalance = getVaultBalance(vault);
        if (vault.getStatus() == VaultStatus.COMPLETED && newBalance.compareTo(vault.getTargetAmount()) < 0) {
            vault.setStatus(VaultStatus.ACTIVE);
            vault = vaultRepository.save(vault);
        }

        return VaultResponse.from(vault, newBalance);
    }

    @Override
    public VaultResponse toggleLock(String userEmail, UUID vaultId) {
        User user = resolveUser(userEmail);
        SavingsVault vault = resolveOwnedVault(vaultId, user, userEmail);

        if (vault.getStatus() == VaultStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Closed vaults cannot be locked or unlocked");
        }

        BigDecimal balance = getVaultBalance(vault);
        if (vault.getStatus() == VaultStatus.LOCKED) {
            vault.setStatus(balance.compareTo(vault.getTargetAmount()) >= 0 ? VaultStatus.COMPLETED : VaultStatus.ACTIVE);
        } else {
            vault.setStatus(VaultStatus.LOCKED);
        }

        SavingsVault saved = vaultRepository.save(vault);
        return VaultResponse.from(saved, balance);
    }

    @Override
    public VaultResponse close(String userEmail, UUID vaultId, String idempotencyKey) {
        User user = resolveUser(userEmail);
        SavingsVault vault = resolveOwnedVault(vaultId, user, userEmail);

        if (vault.getStatus() == VaultStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vault is already closed");
        }
        if (vault.getStatus() == VaultStatus.LOCKED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unlock the vault before closing it");
        }

        BigDecimal remaining = getVaultBalance(vault);
        if (remaining.compareTo(BigDecimal.ZERO) > 0) {
            String resolvedKey = resolveIdempotencyKey(idempotencyKey, "vault-close-" + vaultId);
            transferService.transfer(
                    new TransferRequest(
                            vault.getVaultAccount().getId(),
                            vault.getSourceAccount().getId(),
                            remaining,
                            BigDecimal.ZERO,
                            vault.getCurrency(),
                            "Vault closed payout: " + vault.getName()
                    ),
                    resolvedKey,
                    userEmail
            );
        }

        vault.setStatus(VaultStatus.CLOSED);
        Account vaultAccount = vault.getVaultAccount();
        vaultAccount.setStatus(AccountStatus.CLOSED);
        accountRepository.save(vaultAccount);

        SavingsVault saved = vaultRepository.save(vault);
        return VaultResponse.from(saved, BigDecimal.ZERO);
    }

    private BigDecimal getVaultBalance(SavingsVault vault) {
        return accountService.getAccount(vault.getVaultAccount().getId()).balance();
    }

    private User resolveUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private SavingsVault resolveOwnedVault(UUID vaultId, User user, String userEmail) {
        SavingsVault vault = vaultRepository.findById(vaultId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings vault not found"));
        if (!vault.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedAccountAccessException(vault.getVaultAccount().getId(), userEmail);
        }
        return vault;
    }

    private void verifyAccountOwnership(Account account, User user, String userEmail) {
        if (account.getUser() == null || !account.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedAccountAccessException(account.getId(), userEmail);
        }
    }

    private String generateVaultAccountNumber() {
        String candidate;
        do {
            long num = 1000000000L + (Math.abs(secureRandom.nextLong()) % 9000000000L);
            candidate = "VLT-" + num;
        } while (accountRepository.findByAccountNumber(candidate).isPresent());
        return candidate;
    }

    private String resolveIdempotencyKey(String provided, String fallback) {
        return (provided != null && !provided.isBlank()) ? provided.trim() : fallback;
    }
}
