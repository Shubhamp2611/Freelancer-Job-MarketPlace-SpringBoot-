package com.marketplace.contract;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface MilestoneRepository extends JpaRepository<Milestone, Long>{
	@Query("SELECT m.contract.id FROM Milestone m WHERE m.id = :id")
	Optional<Long> findContractIdById(@Param("id") Long id);

	List<Milestone> findByContract(Contract contract);
	List<Milestone> findByContractAndStatus(Contract contract, MilestoneStatus status);
	List<Milestone> findByContractOrderBySequenceAsc(Contract contract);
}
