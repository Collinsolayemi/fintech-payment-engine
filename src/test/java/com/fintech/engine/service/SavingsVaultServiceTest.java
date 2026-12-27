package com.fintech.engine.service;

import com.fintech.engine.dto.AccountBalanceResponse;
import com.fintech.engine.dto.CreateVaultRequest;
import com.fintech.engine.dto.VaultResponse;
import com.fintech.engine.dto.VaultTransactionRequest;
import com.fintech.engine.model.entity.Account;
import com.fintech.engine.model.entity.SavingsVault;
import com.fintech.engine.model.entity.User;
import com.fintech.engine.model.enums.AccountStatus;
import com.fintech.engine.model.enums.AccountType;
import com.fintech.engine.model.enums.VaultStatus;
import com.fintech.engine.repository.AccountRepository;
import com.fintech.engine.repository.SavingsVaultRepository;
import com.fintech.engine.repository.UserRepository;
import com.fintech.engine.service.impl.SavingsVaultServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SavingsVaultServiceTest {

    @Mock
    private SavingsVaultRepository vaultRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AccountRepository accountRepository;
    @Mock
    private AccountService accountService;
    @Mock
    private TransferService transferService;

    private SavingsVaultServiceImpl service;
    private User user;
    private Account sourceAccount;
    private Account vaultAccount;

    @BeforeEach
    void setUp() {
        service = new SavingsVaultServiceImpl(vaultRepository, userRepository, accountRepository, accountService, transferService);

        user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("alex@fintech.io");

        sourceAccount = new Account(user, "1000100001", "Main USD", AccountType.LIABILITY, "USD");
        sourceAccount.setId(UUID.randomUUID());

        vaultAccount = new Account(user, "VLT-1234567890", "Vault: Emergency", AccountType.LIABILITY, "USD");
        vaultAccount.setId(UUID.randomUUID());
    }

    @Test
    void create_createsDedicatedVaultAccountAndSavesGoal() {
        when(userRepository.findByEmail("alex@fintech.io")).thenReturn(Optional.of(user));
        when(accountRepository.findById(sourceAccount.getId())).thenReturn(Optional.of(sourceAccount));
        when(accountRepository.findByAccountNumber(any())).thenReturn(Optional.empty());
        when(accountRepository.save(any(Account.class))).thenReturn(vaultAccount);
        when(vaultRepository.save(any(SavingsVault.class))).thenAnswer(inv -> {
            SavingsVault v = inv.getArgument(0);
            v.setId(UUID.randomUUID());
            return v;
        });

        VaultResponse response = service.create("alex@fintech.io", new CreateVaultRequest(
                sourceAccount.getId(), "Emergency Fund", new BigDecimal("5000.00"), null
        ));

        assertEquals("Emergency Fund", response.name());
        assertEquals("USD", response.currency());
        assertEquals(VaultStatus.ACTIVE, response.status());
        assertEquals(0, BigDecimal.ZERO.compareTo(response.currentBalance()));
    }

    @Test
    void deposit_marksVaultCompletedWhenTargetReached() {
        SavingsVault vault = buildVault(VaultStatus.ACTIVE);
        when(userRepository.findByEmail("alex@fintech.io")).thenReturn(Optional.of(user));
        when(vaultRepository.findById(vault.getId())).thenReturn(Optional.of(vault));
        when(accountRepository.findById(sourceAccount.getId())).thenReturn(Optional.of(sourceAccount));
        when(accountService.getAccount(vaultAccount.getId())).thenReturn(new AccountBalanceResponse(
                vaultAccount.getId(), vaultAccount.getAccountNumber(), vaultAccount.getAccountName(),
                AccountType.LIABILITY, "USD", AccountStatus.ACTIVE, new BigDecimal("5000.00"),
                OffsetDateTime.now(), user.getId()
        ));
        when(vaultRepository.save(any(SavingsVault.class))).thenAnswer(inv -> inv.getArgument(0));

        VaultResponse response = service.deposit("alex@fintech.io", vault.getId(),
                new VaultTransactionRequest(new BigDecimal("1000.00"), null), "key-1");

        assertEquals(VaultStatus.COMPLETED, response.status());
        assertEquals(100.0, response.progressPercent());
        verify(transferService).transfer(any(), eq("key-1"), eq("alex@fintech.io"));
    }

    @Test
    void withdraw_rejectsWhenVaultIsLocked() {
        SavingsVault vault = buildVault(VaultStatus.LOCKED);
        when(userRepository.findByEmail("alex@fintech.io")).thenReturn(Optional.of(user));
        when(vaultRepository.findById(vault.getId())).thenReturn(Optional.of(vault));

        assertThrows(ResponseStatusException.class, () ->
                service.withdraw("alex@fintech.io", vault.getId(),
                        new VaultTransactionRequest(new BigDecimal("100.00"), null), "key-2")
        );
        verifyNoInteractions(transferService);
    }

    private SavingsVault buildVault(VaultStatus status) {
        SavingsVault vault = new SavingsVault();
        vault.setId(UUID.randomUUID());
        vault.setUser(user);
        vault.setSourceAccount(sourceAccount);
        vault.setVaultAccount(vaultAccount);
        vault.setName("Emergency Fund");
        vault.setCurrency("USD");
        vault.setTargetAmount(new BigDecimal("5000.00"));
        vault.setStatus(status);
        return vault;
    }
}
