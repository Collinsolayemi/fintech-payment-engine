package com.fintech.engine.repository;

import com.fintech.engine.model.entity.SavingsVault;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SavingsVaultRepository extends JpaRepository<SavingsVault, UUID> {
    List<SavingsVault> findByUserIdOrderByCreatedAtDesc(UUID userId);
}
