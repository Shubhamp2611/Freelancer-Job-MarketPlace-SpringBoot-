package com.marketplace.job;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.marketplace.contract.Contract;
import com.marketplace.contract.ContractRepository;
import com.marketplace.contract.ContractStatus;
import com.marketplace.user.Role;
import com.marketplace.user.User;
import com.marketplace.user.UserRepository;

import jakarta.transaction.Transactional;

@Service
@Transactional
public class JobService {

	private final JobRepository jobRepository;
	private final UserRepository userRepository;
	private final ContractRepository contractRepository;
	
	public JobService(JobRepository jobRepository, UserRepository userRepository, ContractRepository contractRepository) {
		super();
		this.jobRepository = jobRepository;
		this.userRepository = userRepository;
		this.contractRepository = contractRepository;
	}
	
	// Create a new job
    public JobResponseDTO createJob(JobRequestDTO jobRequest, Long clientId) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Verify client has CLIENT role
        if (client.getRole() != com.marketplace.user.Role.CLIENT) {  // Use full path
            throw new RuntimeException("Only clients can post jobs");
        }
        
        Job job = new Job();
        job.setTitle(jobRequest.getTitle());
        job.setDescription(jobRequest.getDescription());
        job.setType(jobRequest.getType());
        job.setBudget(jobRequest.getBudget());
        job.setEstimatedDuration(jobRequest.getEstimatedDuration());
        job.setClient(client);
        job.setSkillsRequired(jobRequest.getSkillsRequired());
        job.setDeadline(jobRequest.getDeadline());
        
        Job savedJob = jobRepository.save(job);
        return convertToDTO(savedJob);
    }
	
	//get job by ID
	public JobResponseDTO getJobById(Long jobId) {
		Job job = jobRepository.findById(jobId).orElseThrow(()-> new RuntimeException("Job not found"));
		return convertToDTO(job);
	}
	
	// Add these methods to JobService.java

	// Get all jobs
	public List<JobResponseDTO> getAllJobs() {
	    List<Job> jobs = jobRepository.findAllByOrderByCreatedAtDesc();
	    return jobs.stream()
	            .map(this::convertToDTO)
	            .collect(Collectors.toList());
	}

	// Get jobs by status
	public List<JobResponseDTO> getJobsByStatus(JobStatus status) {
	    List<Job> jobs = jobRepository.findByStatusOrderByCreatedAtDesc(status);
	    return jobs.stream()
	            .map(this::convertToDTO)
	            .collect(Collectors.toList());
	}

	
	//Get all open jobs(for freelancers)
	public List<JobResponseDTO> getOpenJobs(){
		List<Job> jobs = jobRepository.findByStatusOrderByCreatedAtDesc(JobStatus.OPEN);
		
		return jobs.stream()
				.map(this::convertToDTO)
				.collect(Collectors.toList());
	}
	
	//get jobs by Client
	public List<JobResponseDTO> getJobsByClient(Long clientId){
		User client = userRepository.findById(clientId)
				.orElseThrow(() -> new RuntimeException("client not found"));
		
		List<Job> jobs = jobRepository.findByClient(client);
		return jobs.stream()
				.map(this::convertToDTO)
				.collect(Collectors.toList());
	}	
	
	//update job
	public JobResponseDTO updateJob(Long jobId, JobRequestDTO jobRequest, Long clientId){
		Job job = jobRepository.findById(jobId)
				.orElseThrow(() -> new RuntimeException("Job not found"));
		
		//verify clients owns the job
		if(!job.getClient().getId().equals(clientId)) {
			throw new AccessDeniedException("You can only update your own jobs");
		}
		
		//can only update if job is still open
		if(job.getStatus() != JobStatus.OPEN) {
			throw new RuntimeException("Cannot update job that is not OPEN");
		}
		
        job.setTitle(jobRequest.getTitle());
        job.setDescription(jobRequest.getDescription());
        job.setType(jobRequest.getType());
        job.setBudget(jobRequest.getBudget());
        job.setEstimatedDuration(jobRequest.getEstimatedDuration());
        job.setSkillsRequired(jobRequest.getSkillsRequired());
        job.setDeadline(jobRequest.getDeadline());
        
        Job updatedJob = jobRepository.save(job);
        return convertToDTO(updatedJob);
	}

	//Delete job (soft delete - chnange status
	public void deleteJob(Long jobId, Long clientId) {
		Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new RuntimeException("Job not found"));

		//verify client owns the job
		if(!job.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("You can only delete your own jobs");
		}
		if(job.getStatus() != JobStatus.OPEN) {
			throw new RuntimeException("Only OPEN jobs can be cancelled");
		}
		
		job.setStatus(JobStatus.CANCELLED);
		jobRepository.save(job);
	}
	
	//Search jobs with optional filters
	public Page<JobResponseDTO> searchJobs(String keyword, JobType type, java.math.BigDecimal minBudget,
	                                       java.math.BigDecimal maxBudget, Pageable pageable) {
		Page<Job> jobs = jobRepository.searchJobsFiltered(
				keyword != null ? keyword : "", type, minBudget, maxBudget, pageable);
		return jobs.map(this::convertToDTO);
	}

	//Search jobs
	public Page<JobResponseDTO> searchJobs(String keyword, Pageable pageable){
		Page<Job> jobs = jobRepository.searchJobs(keyword, pageable);
		return jobs.map(this::convertToDTO);
	}

	// Recommend freelancers for a job with an explainable score (owner only)
	public List<FreelancerMatchDTO> recommendFreelancers(Long jobId, Long clientId) {
		Job job = jobRepository.findById(jobId)
				.orElseThrow(() -> new RuntimeException("Job not found"));
		if (!job.getClient().getId().equals(clientId)) {
			throw new AccessDeniedException("You can only view recommendations for your own jobs");
		}

		Set<String> jobTokens = Arrays.stream(
						((job.getSkillsRequired() != null ? job.getSkillsRequired() : "") + " " + job.getTitle())
								.toLowerCase().split("[,\\s]+"))
				.filter(s -> s.length() > 1)
				.collect(Collectors.toSet());

		return userRepository.findByRole(Role.FREELANCER).stream()
				.map(f -> scoreFreelancer(f, jobTokens))
				.sorted(Comparator.comparingInt(FreelancerMatchDTO::score).reversed())
				.limit(10)
				.toList();
	}

	private FreelancerMatchDTO scoreFreelancer(User freelancer, Set<String> jobTokens) {
		List<Contract> contracts = contractRepository.findByFreelancer(freelancer);
		long completed = contracts.stream().filter(c -> c.getStatus() == ContractStatus.COMPLETED).count();
		double avgRating = contracts.stream()
				.filter(c -> c.getClientRating() != null)
				.mapToInt(Contract::getClientRating)
				.average()
				.orElse(0.0);

		String historyText = contracts.stream()
				.map(c -> (c.getTitle() + " " + c.getDescription()).toLowerCase())
				.collect(Collectors.joining(" "));
		long matchedTokens = jobTokens.stream().filter(historyText::contains).count();

		int score = 20; // base availability score
		if (freelancer.isEmailVerified()) score += 15;
		score += (int) Math.min(30, completed * 10);
		score += (int) Math.round(avgRating * 4); // up to +20
		if (!jobTokens.isEmpty()) {
			score += (int) Math.min(15, (matchedTokens * 15) / jobTokens.size());
		}
		score = Math.min(100, score);

		String explanation = String.format(
				"%d completed contract(s), %.1f avg rating, %d/%d skill keyword match(es)%s",
				completed, avgRating, matchedTokens, jobTokens.size(),
				freelancer.isEmailVerified() ? ", verified email" : "");
		return new FreelancerMatchDTO(freelancer.getId(), freelancer.getName(), freelancer.getEmail(), score, explanation);
	}
	
	private JobResponseDTO convertToDTO(Job job) {
		JobResponseDTO dto = new JobResponseDTO();
	       dto.setId(job.getId());
	        dto.setTitle(job.getTitle());
	        dto.setDescription(job.getDescription());
	        dto.setStatus(job.getStatus());
	        dto.setType(job.getType());
	        dto.setBudget(job.getBudget());
	        dto.setEstimatedDuration(job.getEstimatedDuration());
	        dto.setClientId(job.getClient().getId());
	        dto.setClientName(job.getClient().getName());
	        
	        if(job.getAssignedFreelancer() != null) {
	        	dto.setAssignedFreeLancerId(job.getAssignedFreelancer().getId());
	        }
	        
	        dto.setSkillsRequired(job.getSkillsRequired());
	        dto.setCreatedAt(job.getCreatedAt());
	        dto.setDeadline(job.getDeadline());
	        
	        return dto;
	}
}
