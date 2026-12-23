package com.ivirral.drive.repository;

import com.ivirral.drive.model.MissedCallEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MissedCallEventRepository extends JpaRepository<MissedCallEvent, Long> {
    Optional<MissedCallEvent> findByExternalCallId(String externalCallId);
    List<MissedCallEvent> findTop50ByOrderByCreatedAtDesc();
    boolean existsByCallerPhoneAndCreatedAtAfterAndSmsStatusNotIn(
        String callerPhone, Instant after, Collection<String> ignoredStatuses);
}
