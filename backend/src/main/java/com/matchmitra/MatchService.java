package com.matchmitra;
import com.fasterxml.jackson.databind.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.time.Instant;
import java.util.*;
import org.springframework.web.util.UriComponentsBuilder;
@Service
public class MatchService {
 private final MatchRepository repo; private final ObjectMapper json; private final RestClient http=RestClient.create();
 @Value("${matchmitra.cricket.url}") String url;
 @Value("${matchmitra.cricket.key:}") String key;
 public MatchService(MatchRepository r,ObjectMapper j){repo=r;json=j;}
 @Scheduled(fixedDelay=180000,initialDelay=5000) public void scheduled(){refresh();}
 public Map<String,Object> refresh(){
  if(key.isBlank())return Map.of("configured",false,"message","CRICKET_API_KEY is not configured.");
  try{
   String raw=http.get().uri(url+"?apikey="+key+"&offset=0").retrieve().body(String.class);
   JsonNode root=json.readTree(raw);
   if(root.has("status")&&!root.path("status").asText().equalsIgnoreCase("success")) throw new IllegalStateException(root.path("message").asText("Provider request failed"));
   int count=0;
   for(JsonNode n:root.path("data")){
    String id=n.path("id").asText(); if(id.isBlank())continue;
    MatchRecord m=repo.findById(id).orElseGet(MatchRecord::new);
    m.id=id;m.name=n.path("name").asText("Cricket match");m.matchType=n.path("matchType").asText("");
    m.status=n.path("status").asText("");m.venue=n.path("venue").asText("");m.date=n.path("date").asText("");
    m.scoreJson=json.writeValueAsString(n.path("score"));m.detailsJson=json.writeValueAsString(n);m.updatedAt=Instant.now().toString();repo.save(m);count++;
   }
   return Map.of("configured",true,"updatedMatches",count,"updatedAt",Instant.now().toString());
  }catch(Exception e){return Map.of("configured",true,"error",e.getMessage()==null?"Provider request failed":e.getMessage());}
 }
 public List<Map<String,Object>> all(){return repo.findAll().stream().map(this::view).toList();}
 public Map<String,Object> one(String id){return repo.findById(id).map(this::view).orElseThrow(()->new NoSuchElementException("Match not found. Refresh scores first."));}
 public Map<String,Object> scorecard(String id){
  if(key.isBlank()) throw new IllegalStateException("CRICKET_API_KEY is not configured.");
  if(!repo.existsById(id)) throw new NoSuchElementException("Match not found. Refresh scores first.");
  try {
   String endpoint="https://api.cricapi.com/v1/match_scorecard";
   String uri=UriComponentsBuilder.fromHttpUrl(endpoint).queryParam("apikey",key).queryParam("offset","0").queryParam("id",id).build().encode().toUriString();
   String raw=http.get().uri(uri).retrieve().body(String.class);
   JsonNode root=json.readTree(raw);
   if(!root.path("status").asText("").equalsIgnoreCase("success"))
    throw new IllegalStateException(root.path("message").asText("Scorecard is unavailable for this match."));
   JsonNode data=root.path("data");
   if(data.isMissingNode()||data.isNull()) throw new IllegalStateException("The provider returned no scorecard data.");
   return Map.of("status","success","data",data,"info",root.path("info"));
  } catch(IllegalStateException e){throw e;}
    catch(Exception e){throw new IllegalStateException("Unable to load scorecard: "+(e.getMessage()==null?"Provider request failed":e.getMessage()));}
 }
 Map<String,Object> view(MatchRecord m){
  try{
   JsonNode details=json.readTree(m.detailsJson==null?"{}":m.detailsJson);
   Map<String,Object> out=new LinkedHashMap<>();
   out.put("id",m.id);out.put("name",m.name);out.put("matchType",safe(m.matchType));out.put("status",safe(m.status));
   out.put("venue",safe(m.venue));out.put("date",safe(m.date));out.put("score",json.readTree(m.scoreJson==null?"[]":m.scoreJson));
   for(String field:List.of("teams","teamInfo","dateTimeGMT","series_id","fantasyEnabled","bbbEnabled","hasSquad","matchStarted","matchEnded"))
    if(details.has(field)) out.put(field,json.treeToValue(details.get(field),Object.class));
   out.put("updatedAt",safe(m.updatedAt));return out;
  }catch(Exception e){throw new IllegalStateException(e);}
 }
 String safe(String s){return s==null?"":s;}
}
