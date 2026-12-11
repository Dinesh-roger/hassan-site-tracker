package com.hassan.tracker.repo;

import com.hassan.tracker.domain.Task;
import com.hassan.tracker.domain.TaskStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long> {
    @EntityGraph(attributePaths = "assignee")
    List<Task> findByProjectIdAndCompanyIdOrderByCreatedAtAsc(Long projectId, Long companyId);
    Optional<Task> findByIdAndCompanyId(Long id, Long companyId);
    long countByProjectId(Long projectId);
    long countByProjectIdAndStatus(Long projectId, TaskStatus status);
    long countByCompanyIdAndAssignee_IdAndStatusNot(Long companyId, Long assigneeId, TaskStatus status);
    @Query("select t.projectId, t.status, count(t) from Task t where t.companyId = :cid group by t.projectId, t.status")
    List<Object[]> countByProjectAndStatus(@Param("cid") Long cid);

    void deleteByProjectId(Long projectId);
}
