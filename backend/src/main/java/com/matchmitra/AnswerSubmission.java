package com.matchmitra;
import jakarta.persistence.*;
@Entity
@Table(uniqueConstraints=@UniqueConstraint(columnNames={"round_id","question_id","nickname"}))
public class AnswerSubmission {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public Long roundId; public Long questionId; public String nickname;
 public int selectedIndex; public boolean correct; public int points; public long submittedAt=System.currentTimeMillis();
}
