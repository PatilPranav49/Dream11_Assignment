package com.matchmitra;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface AnswerRepository extends JpaRepository<AnswerSubmission,Long> {
 boolean existsByRoundIdAndQuestionIdAndNickname(Long r,Long q,String n);
 List<AnswerSubmission> findAllByOrderByPointsDescSubmittedAtAsc();
}
