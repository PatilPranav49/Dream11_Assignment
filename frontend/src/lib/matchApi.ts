import { apiGet, apiPost } from "@/lib/api";

export interface TeamInfo {
  name?: string;
  img?: string;
}

export interface ScoreLine {
  inning?: string;
  r?: number;
  w?: number;
  o?: number | string;
}

export interface Match {
  id: string;
  name: string;
  matchType?: string;
  date?: string;
  status?: string;
  venue?: string;
  teams?: string[];
  teamInfo?: TeamInfo[];
  score?: ScoreLine[];
  matchStarted?: boolean;
  matchEnded?: boolean;
  series_id?: string;
}

export interface BattingRow {
  batsman?: { name?: string };
  "dismissal-text"?: string;
  r?: number;
  b?: number;
  "4s"?: number;
  "6s"?: number;
  sr?: number | string;
}

export interface BowlingRow {
  bowler?: { name?: string };
  o?: number | string;
  m?: number;
  r?: number;
  w?: number;
  nb?: number;
  wd?: number;
  eco?: number | string;
}

export interface InningsScorecard {
  inning?: string;
  batting?: BattingRow[];
  bowling?: BowlingRow[];
  extras?: Record<string, number | string>;
}

export interface ScorecardData {
  score?: ScoreLine[];
  status?: string;
  tossWinner?: string;
  tossChoice?: string;
  scorecard?: InningsScorecard[];
}

export interface ScorecardResponse {
  data?: ScorecardData | null;
}

export interface RefreshResponse {
  message?: string;
  updatedMatches?: number;
  error?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
}

export interface QuizRound {
  id: string;
  questions: QuizQuestion[];
}

export interface AnswerResponse {
  correct: boolean;
  explanation?: string;
}

export interface LeaderboardEntry {
  nickname: string;
  points: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface ChatResponse {
  answer?: string;
  error?: string;
}

export async function getMatches(): Promise<Match[]> {
  const data = await apiGet<Match[] | { matches?: Match[] }>("/matches");
  return Array.isArray(data) ? data : Array.isArray(data.matches) ? data.matches : [];
}

export function refreshMatches() {
  return apiPost<RefreshResponse>("/matches/refresh");
}

export function getScorecard(matchId: string) {
  return apiGet<ScorecardResponse>(`/matches/${matchId}/scorecard`);
}

export function getAnalysis(matchId: string) {
  return apiGet<{ analysis?: string }>(`/matches/${matchId}/analysis`);
}

export function generateQuiz(matchId: string) {
  return apiPost<QuizRound>(`/matches/${matchId}/quiz`);
}

export function submitQuizAnswer(roundId: string, payload: { nickname: string; questionId: string; selectedIndex: number }) {
  return apiPost<AnswerResponse>(`/quiz/${roundId}/answers`, payload);
}

export function getLeaderboard() {
  return apiGet<LeaderboardEntry[]>("/leaderboard");
}

export function sendChatMessage(payload: { message: string; conversationHistory: ChatMessage[] }) {
  return apiPost<ChatResponse>("/chat", payload);
}

export function friendlyError(error: unknown, fallback = "Something went wrong. Please try again shortly.") {
  if (error instanceof Error && error.message) {
    if (error.message.includes("request failed with")) return fallback;
    return error.message;
  }
  return fallback;
}