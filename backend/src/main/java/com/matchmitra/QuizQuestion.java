package com.matchmitra;
import jakarta.persistence.*;
import java.util.*;
@Entity
public class QuizQuestion {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(fetch=FetchType.LAZY) public QuizRound round;
 @Column(length=1200) public String question;
 @ElementCollection(fetch=FetchType.EAGER) @CollectionTable(name="quiz_options",joinColumns=@JoinColumn(name="question_id"))
 @Column(name="option_text",length=500) public List<String> options=new ArrayList<>();
 public int correctIndex;
 @Column(length=1200) public String explanation;
}
