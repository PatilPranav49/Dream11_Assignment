package com.matchmitra;
import jakarta.persistence.*;
@Entity @Table(name="matches")
public class MatchRecord {
 @Id public String id;
 public String name;
 public String matchType;
 @Column(length=1000) public String status;
 public String venue;
 public String date;
 @Column(length=8000) public String scoreJson;
 @Column(length=20000) public String detailsJson;
 public String updatedAt;
 public MatchRecord() {}
}
