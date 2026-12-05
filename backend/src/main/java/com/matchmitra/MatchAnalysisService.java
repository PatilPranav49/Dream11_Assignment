
package com.matchmitra;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class MatchAnalysisService {

    private final MatchRepository repo;
    private final ObjectMapper json;
    private final ChatService chat;

    public MatchAnalysisService(
            MatchRepository repo,
            ObjectMapper json,
            ChatService chat) {
        this.repo = repo;
        this.json = json;
        this.chat = chat;
    }

    public Map<String, Object> analyze(String id) {

        MatchRecord match = repo.findById(id)
                .orElseThrow(() ->
                        new NoSuchElementException("Match not found."));

        try {
            JsonNode details = json.readTree(
                    match.detailsJson == null ? "{}" : match.detailsJson
            );

            StringBuilder context = new StringBuilder();

            context.append("Match: ").append(match.name).append("\n");
            context.append("Format: ").append(match.matchType).append("\n");
            context.append("Result/status: ").append(match.status).append("\n");
            context.append("Venue: ").append(match.venue).append("\n");
            context.append("Teams: ").append(details.path("teams")).append("\n");
            context.append("Scores: ")
                    .append(json.writeValueAsString(details.path("score")))
                    .append("\n");
            context.append("Started: ")
                    .append(details.path("matchStarted").asBoolean()).append("\n");
            context.append("Ended: ")
                    .append(details.path("matchEnded").asBoolean());

            String prompt =
                    "Analyze this cricket match using the supplied facts. " +
                    "Explain the match situation, batting and bowling " +
                    "performance, chase pressure where applicable, and " +
                    "reasons for the result if completed. Use only provided " +
                    "data. Never invent statistics or events. Mention " +
                    "limitations where detailed information is unavailable.\n\n" +
                    context;

            if (prompt.length() > 1190) {
                throw new IllegalStateException(
                        "Match data exceeds the AI message limit."
                );
            }

            Map<String, Object> request = new LinkedHashMap<>();
            request.put("message", prompt);
            request.put("conversationHistory", List.of());

            String answer = chat.analyzeMatch(context.toString());

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("matchId", id);
            result.put("matchName", match.name);
            result.put("analysis", answer);

            return result;

        } catch (NoSuchElementException | IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Unable to generate match analysis."
            );
        }
    }
}
