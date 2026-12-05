package com.matchmitra;
import com.fasterxml.jackson.databind.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import java.util.*;
@Service
public class QuizService {
 private final MatchService matches;private final QuizRoundRepository rounds;private final AnswerRepository answers;private final ObjectMapper json;private final RestClient http=RestClient.create();
 @Value("${matchmitra.gemini.key:}") String key;@Value("${matchmitra.gemini.model}") String model;
 public QuizService(MatchService m,QuizRoundRepository r,AnswerRepository a,ObjectMapper j){matches=m;rounds=r;answers=a;json=j;}
 @Transactional public Map<String,Object> create(String matchId){
  if(key.isBlank())throw new IllegalStateException("GEMINI_API_KEY is not configured.");
  try{
   String prompt="Create exactly five multiple-choice cricket questions using the supplied match JSON and stable cricket rules. Do not invent match events, player stats or scores. Return only JSON: {\"questions\":[{\"question\":\"...\",\"options\":[\"A\",\"B\",\"C\",\"D\"],\"correctIndex\":0,\"explanation\":\"...\"}]}. Each question must have four distinct options and correctIndex 0-3. Match: "+json.writeValueAsString(matches.one(matchId));
   Map<String,Object> body=Map.of("contents",List.of(Map.of("parts",List.of(Map.of("text",prompt)))));
   String raw=http.post().uri("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent?key="+key).body(body).retrieve().body(String.class);
   String txt=json.readTree(raw).path("candidates").path(0).path("content").path("parts").path(0).path("text").asText();
   txt=txt.replaceAll("^```(?:json)?\\s*","").replaceAll("\\s*```$","");
   int s=txt.indexOf('{'),e=txt.lastIndexOf('}');if(s<0||e<s)throw new IllegalStateException("Gemini did not return JSON.");
   JsonNode arr=json.readTree(txt.substring(s,e+1)).path("questions");if(!arr.isArray()||arr.size()!=5)throw new IllegalStateException("Gemini returned an invalid five-question quiz.");
   QuizRound round=new QuizRound();round.matchId=matchId;
   for(JsonNode n:arr){
    JsonNode opts=n.path("options");int ci=n.path("correctIndex").asInt(-1);
    if(!opts.isArray()||opts.size()!=4||ci<0||ci>3)throw new IllegalStateException("Quiz validation failed. Generate another round.");
    QuizQuestion q=new QuizQuestion();q.question=n.path("question").asText();q.correctIndex=ci;q.explanation=n.path("explanation").asText();
    Set<String> distinct=new HashSet<>();opts.forEach(o->{q.options.add(o.asText());distinct.add(o.asText());});
    if(q.question.isBlank()||distinct.size()!=4)throw new IllegalStateException("Quiz validation failed. Generate another round.");
    round.add(q);
   }
   return publicRound(rounds.save(round));
  }catch(IllegalStateException e){throw e;}catch(Exception e){throw new IllegalStateException("Quiz generation failed: "+e.getMessage());}
 }
 public Map<String,Object> get(Long id){return publicRound(rounds.findById(id).orElseThrow(()->new NoSuchElementException("Quiz round not found.")));}
 Map<String,Object> publicRound(QuizRound r){
  List<Map<String,Object>> qs=r.questions.stream().map(q->Map.<String,Object>of("id",q.id,"question",q.question,"options",q.options)).toList();
  return Map.of("id",r.id,"matchId",r.matchId,"questions",qs,"createdAt",r.createdAt.toString());
 }
 @Transactional public Map<String,Object> answer(Long roundId,Map<String,Object> b){
  QuizRound r=rounds.findById(roundId).orElseThrow(()->new NoSuchElementException("Quiz round not found."));
  String nick=String.valueOf(b.getOrDefault("nickname","Guest")).trim();if(nick.isBlank()||nick.length()>24)throw new IllegalArgumentException("Nickname must be 1-24 characters.");
  Long qid=Long.valueOf(String.valueOf(b.get("questionId")));int selected=Integer.parseInt(String.valueOf(b.get("selectedIndex")));
  QuizQuestion q=r.questions.stream().filter(x->x.id.equals(qid)).findFirst().orElseThrow(()->new IllegalArgumentException("Question is not in this round."));
  if(selected<0||selected>3)throw new IllegalArgumentException("Invalid option.");
  if(answers.existsByRoundIdAndQuestionIdAndNickname(roundId,qid,nick))throw new IllegalArgumentException("Already answered this question.");
  boolean correct=selected==q.correctIndex;AnswerSubmission a=new AnswerSubmission();a.roundId=roundId;a.questionId=qid;a.nickname=nick;a.selectedIndex=selected;a.correct=correct;a.points=correct?100:0;answers.save(a);
  return Map.of("correct",correct,"points",a.points,"explanation",q.explanation);
 }
 public List<Map<String,Object>> leaderboard(){
  Map<String,Integer> totals=new HashMap<>();answers.findAllByOrderByPointsDescSubmittedAtAsc().forEach(a->totals.merge(a.nickname,a.points,Integer::sum));
  return totals.entrySet().stream().sorted(Map.Entry.<String,Integer>comparingByValue().reversed()).map(e->Map.<String,Object>of("nickname",e.getKey(),"points",e.getValue())).toList();
 }
}
