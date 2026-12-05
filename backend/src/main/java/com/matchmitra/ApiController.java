package com.matchmitra;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.http.HttpStatus;

import java.util.*;
@RestController @RequestMapping("/api") @CrossOrigin(origins="http://localhost:5173")
public class ApiController {

 private final MatchService matches;
 private final QuizService quizzes;
 private final ChatService chat;
 private final MatchAnalysisService analysis;
public ApiController(MatchService m, QuizService q, ChatService c,
                     MatchAnalysisService a) {
    matches = m;
    quizzes = q;
    chat = c;
    analysis = a;
}
 @GetMapping("/health") public Map<String,String> health(){return Map.of("status","UP");}
 @GetMapping("/matches") public List<Map<String,Object>> matches(){return matches.all();}
 @GetMapping("/matches/{id}") public Map<String,Object> match(@PathVariable String id){return matches.one(id);}
 @GetMapping("/matches/{id}/scorecard") public Map<String,Object> scorecard(@PathVariable String id){return matches.scorecard(id);}
 @PostMapping("/matches/refresh") public Map<String,Object> refresh(){return matches.refresh();}
@GetMapping("/matches/{id}/analysis")
public Map<String, Object> analyze(@PathVariable String id) {
    return analysis.analyze(id);
}


 @GetMapping(value="/matches/stream",produces=MediaType.TEXT_EVENT_STREAM_VALUE)
 public SseEmitter stream(){SseEmitter e=new SseEmitter(0L);try{e.send(SseEmitter.event().name("connected").data("ok"));}catch(Exception ignored){}return e;}
 @PostMapping("/chat")
public Map<String, Object> chat(@RequestBody Map<String, Object> body) {
    try {
        return chat.chat(body);
    } catch (Exception e) {
        return Map.of(
            "error", "I'm having trouble responding right now. Please try again in a moment."
        );
    }
}
 @PostMapping("/matches/{id}/quiz") public Map<String,Object> create(@PathVariable String id){return quizzes.create(id);}
 @GetMapping("/quiz/{id}") public Map<String,Object> quiz(@PathVariable Long id){return quizzes.get(id);}
 @PostMapping("/quiz/{id}/answers") public Map<String,Object> answer(@PathVariable Long id,@RequestBody Map<String,Object>b){return quizzes.answer(id,b);}
 @GetMapping("/leaderboard") public List<Map<String,Object>> leaderboard(){return quizzes.leaderboard();}
 @ExceptionHandler(NoSuchElementException.class) @ResponseStatus(HttpStatus.NOT_FOUND) public Map<String,String> missing(Exception e){return Map.of("error",e.getMessage());}
 @ExceptionHandler({IllegalArgumentException.class,IllegalStateException.class}) @ResponseStatus(HttpStatus.BAD_REQUEST) public Map<String,String> bad(Exception e){return Map.of("error",e.getMessage());}
}
