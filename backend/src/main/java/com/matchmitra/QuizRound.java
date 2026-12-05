package com.matchmitra;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;
@Entity
public class QuizRound {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public String matchId;
 public Instant createdAt=Instant.now();
 @OneToMany(mappedBy="round",cascade=CascadeType.ALL,fetch=FetchType.EAGER,orphanRemoval=true)
 public List<QuizQuestion> questions=new ArrayList<>();
 public void add(QuizQuestion q){questions.add(q);q.round=this;}
}
