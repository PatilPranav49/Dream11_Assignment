import { useEffect, useMemo, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity, ArrowLeft, ArrowUpRight, BarChart3, CalendarDays, Check, ChevronRight,
  CircleAlert, CircleDot, Clock3, CloudOff, LoaderCircle, MapPin, Radio, RefreshCw,
  Send, Shield, Sparkles, Target, Trophy, UserRound, X, Zap,
} from "@/lib/lucide-react";
import ChatWidget from "@/components/ChatWidget";
import {
  friendlyError, generateQuiz, getAnalysis, getLeaderboard, getMatches, getScorecard,
  refreshMatches, submitQuizAnswer, type AnswerResponse, type InningsScorecard, type Match,
  type QuizQuestion, type QuizRound, type ScoreLine,
} from "@/lib/matchApi";

function statusKind(match: Match): "live" | "completed" | "upcoming" {
  if (match.matchEnded) return "completed";
  if (match.matchStarted) return "live";
  return "upcoming";
}

function statusLabel(match: Match) {
  const kind = statusKind(match);
  return kind === "live" ? "Live now" : kind === "completed" ? "Completed" : "Upcoming";
}

function formatScore(score?: ScoreLine[]) {
  if (!Array.isArray(score) || !score.length) return "Score unavailable";
  return score.map((item) => `${item.r ?? "?"}-${item.w ?? "?"} (${item.o ?? "?"} ov)`).join("  ·  ");
}

function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "TM";
}

function TeamMark({ name, image, small = false }: { name: string; image?: string; small?: boolean }) {
  return image ? (
    <img className={small ? "team-mark team-mark-small" : "team-mark"} src={image} alt={`${name} logo`} data-testid={`team-logo-${name.replace(/\s+/g, "-").toLowerCase()}`} />
  ) : (
    <span className={small ? "team-mark team-mark-small team-mark-fallback" : "team-mark team-mark-fallback"} data-testid={`team-logo-fallback-${name.replace(/\s+/g, "-").toLowerCase()}`}>
      <Shield size={small ? 16 : 23} strokeWidth={1.8} />
    </span>
  );
}

function EmptyState({ loading, error, onRefresh }: { loading: boolean; error?: unknown; onRefresh: () => void }) {
  return (
    <div className="empty-state" data-testid="matches-empty-state">
      <div className="empty-icon"><CloudOff size={24} /></div>
      <span className="eyebrow">MATCH FEED</span>
      <h3>{loading ? "Loading current matches" : error ? "Match feed unavailable" : "No match data yet"}</h3>
      <p>{error ? friendlyError(error, "The cricket data provider is temporarily unavailable.") : "Refresh scores to fetch the latest fixtures from the cricket data provider."}</p>
      <button className="button button-secondary" onClick={onRefresh} data-testid="matches-empty-refresh-button">
        <RefreshCw size={14} /> Try again
      </button>
    </div>
  );
}

function AnalysisReport({ analysis }: { analysis: string }) {
  const lines = analysis.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return (
    <div className="analysis-report" data-testid="analysis-report">
      {lines.map((line, index) => {
        const normalized = line.replace(/^[#\-•*\d.\s]+/, "").toLowerCase();
        const isHeading = /^(match overview|batting analysis|bowling analysis|match pressure|key performances?|reasons? behind the result|result|summary)/.test(normalized);
        const isBullet = /^[-•*]/.test(line);
        if (isHeading) return <h4 key={`${line}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span>{line.replace(/^#+\s*/, "")}</h4>;
        if (isBullet) return <p className="analysis-bullet" key={`${line}-${index}`}>{line.replace(/^[-•*]\s*/, "")}</p>;
        return <p key={`${line}-${index}`}>{line}</p>;
      })}
    </div>
  );
}

function ScoreTable({ innings, score, index }: { innings: InningsScorecard; score?: ScoreLine; index: number }) {
  return (
    <div className="innings" data-testid={`innings-${index + 1}`}>
      <div className="innings-heading">
        <div><span className="eyebrow">INNINGS {String(index + 1).padStart(2, "0")}</span><h3>{innings.inning || `Innings ${index + 1}`}</h3></div>
        <strong>{score ? `${score.r ?? "—"}/${score.w ?? "—"} <small>(${score.o ?? "—"} ov)</small>` : ""}</strong>
      </div>
      <h4 className="table-label"><BarChart3 size={14} /> Batting</h4>
      <div className="table-scroll">
        <table data-testid={`batting-table-${index + 1}`}>
          <thead><tr><th>Batter</th><th>Dismissal</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
          <tbody>{(innings.batting || []).map((row, rowIndex) => <tr key={`${row.batsman?.name || "batter"}-${rowIndex}`}><td className="player-cell">{row.batsman?.name || "—"}</td><td className="dismissal-cell">{row["dismissal-text"] || "—"}</td><td>{row.r ?? 0}</td><td>{row.b ?? 0}</td><td>{row["4s"] ?? 0}</td><td>{row["6s"] ?? 0}</td><td className="accent-cell">{row.sr ?? "—"}</td></tr>)}</tbody>
        </table>
      </div>
      <h4 className="table-label"><Target size={14} /> Bowling</h4>
      <div className="table-scroll">
        <table data-testid={`bowling-table-${index + 1}`}>
          <thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>NB</th><th>WD</th><th>ECON</th></tr></thead>
          <tbody>{(innings.bowling || []).map((row, rowIndex) => <tr key={`${row.bowler?.name || "bowler"}-${rowIndex}`}><td className="player-cell">{row.bowler?.name || "—"}</td><td>{row.o ?? "—"}</td><td>{row.m ?? 0}</td><td>{row.r ?? 0}</td><td className="accent-cell">{row.w ?? 0}</td><td>{row.nb ?? 0}</td><td>{row.wd ?? 0}</td><td>{row.eco ?? "—"}</td></tr>)}</tbody>
        </table>
      </div>
      {innings.extras && Object.keys(innings.extras).length > 0 && <p className="table-note">Extras: {Object.entries(innings.extras).map(([key, value]) => `${key} ${value}`).join(" · ")}</p>}
    </div>
  );
}

function Home() {
  const queryClient = useQueryClient();
  const [match, setMatch] = useState<Match | null>(null);
  const [nickname, setNickname] = useState(() => { try { return localStorage.getItem("mm-name") || "Guest"; } catch { return "Guest"; } });
  const [round, setRound] = useState<QuizRound | null>(null);
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [done, setDone] = useState<Record<string, AnswerResponse>>({});
  const [analysis, setAnalysis] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [notice, setNotice] = useState("");

  const matchesQuery = useQuery({ queryKey: ["matches"], queryFn: getMatches, refetchInterval: 60_000 });
  const leaderboardQuery = useQuery({ queryKey: ["leaderboard"], queryFn: getLeaderboard, refetchInterval: 60_000 });
  const scorecardQuery = useQuery({ queryKey: ["scorecard", match?.id], queryFn: () => getScorecard(match!.id), enabled: Boolean(match) });
  const refreshMutation = useMutation({ mutationFn: refreshMatches, onSuccess: async (result) => { await queryClient.invalidateQueries({ queryKey: ["matches"] }); setNotice(result.message || "Match feed updated."); }, onError: (error) => setNotice(friendlyError(error, "Unable to refresh the match feed.")) });
  const analysisMutation = useMutation({ mutationFn: () => getAnalysis(match!.id), onSuccess: (result) => { setAnalysis(result.analysis || "Analysis unavailable."); setAnalysisError(""); }, onError: (error) => { setAnalysis(""); setAnalysisError(friendlyError(error, "AI analysis is unavailable for this match right now.")); } });
  const quizMutation = useMutation({ mutationFn: () => generateQuiz(match!.id), onSuccess: (result) => { setRound(result); setChosen({}); setDone({}); setNotice("Quiz ready. Submit your answers to earn points."); }, onError: (error) => setNotice(friendlyError(error, "Unable to generate a quiz for this match.")) });
  const answerMutation = useMutation({ mutationFn: (question: QuizQuestion) => submitQuizAnswer(round!.id, { nickname: nickname.trim() || "Guest", questionId: question.id, selectedIndex: Number(chosen[question.id]) }), onSuccess: (result, question) => { setDone((current) => ({ ...current, [question.id]: result })); queryClient.invalidateQueries({ queryKey: ["leaderboard"] }); } });

  useEffect(() => { try { localStorage.setItem("mm-name", nickname); } catch { /* storage can be unavailable in private browsers */ } }, [nickname]);

  const matches = matchesQuery.data || [];
  const leaders = leaderboardQuery.data || [];
  const teams = match?.teams || [];
  const scorecard = scorecardQuery.data?.data || null;
  const innings = scorecard?.score || match?.score || [];
  const teamImage = (name: string) => match?.teamInfo?.find((team) => team.name?.toLowerCase() === name.toLowerCase())?.img;
  const matchError = matchesQuery.error;
  const completedCount = useMemo(() => matches.filter((item) => statusKind(item) === "completed").length, [matches]);

  function openMatch(selectedMatch: Match) {
    setMatch(selectedMatch); setRound(null); setChosen({}); setDone({}); setAnalysis(""); setAnalysisError(""); setNotice("");
  }

  function closeMatch() {
    setMatch(null); setRound(null); setAnalysis(""); setAnalysisError(""); setNotice("");
  }

  const refresh = () => { setNotice("Fetching current matches…"); refreshMutation.mutate(); };

  return (
    <div className="app-shell" data-testid="matchmitra-app">
      <header className="site-header" data-testid="site-header">
        <a className="brand" href="#top" data-testid="brand-home-link"><span className="brand-mark"><CircleDot size={21} /></span><span><strong>MatchMitra</strong><small>Cricket intelligence, together</small></span></a>
        <nav className="desktop-nav" aria-label="Main navigation" data-testid="main-navigation"><a href="#live-centre" data-testid="nav-live-centre-link">Live centre</a><a href="#quiz-arena" data-testid="nav-quiz-link">Quiz arena</a><a href="#leaderboard" data-testid="nav-leaderboard-link">Leaderboard</a></nav>
        <div className="header-status" data-testid="header-status"><span className="status-dot" /> Cricket arena <ArrowUpRight size={14} /></div>
      </header>

      <main id="top" className="content-shell">
        <section className="hero-section" data-testid="hero-section">
          <div className="hero-copy"><span className="eyebrow hero-eyebrow"><Zap size={12} /> THE MATCH IS BETTER TOGETHER</span><h1>Follow the game.<br /><em>Play the moment.</em></h1><p>Live match updates, deep scorecards, AI-powered insights and a fan ranking built around the game you love.</p><div className="hero-actions"><a className="button button-primary" href="#live-centre" data-testid="hero-live-centre-button">Explore live centre <ChevronRight size={16} /></a><span className="hero-note"><Activity size={14} /> Real-time cricket intelligence</span></div></div>
          <div className="hero-visual" aria-hidden="true"><div className="visual-grid" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-ball"><CircleDot size={52} strokeWidth={1.2} /></div><span className="orbit-label label-top">LIVE / 01</span><span className="orbit-label label-bottom">AI INSIGHT</span></div>
        </section>

        <section className="signal-strip" data-testid="signal-strip"><div><span className="signal-icon"><Radio size={15} /></span><span><b>Live centre</b><small>Keep up with every over</small></span></div><div><span className="signal-icon"><Sparkles size={15} /></span><span><b>AI match analysis</b><small>Read the story behind the score</small></span></div><div><span className="signal-icon"><Trophy size={15} /></span><span><b>Fan rankings</b><small>{leaders.length ? `${leaders.length} players on the board` : "Make your mark in the arena"}</small></span></div></section>

        {notice && <div className="notice-banner" role="status" data-testid="notice-banner"><Check size={16} /> {notice}<button onClick={() => setNotice("")} aria-label="Dismiss notice" data-testid="dismiss-notice-button"><X size={14} /></button></div>}
        {matchError && !match && <div className="error-banner" role="alert" data-testid="match-feed-error"><CircleAlert size={17} /><span><strong>Match feed needs a moment.</strong>{friendlyError(matchError, "The provider did not return match data.")}</span><button className="button button-small" onClick={refresh} data-testid="match-feed-error-refresh-button"><RefreshCw size={13} /> Refresh</button></div>}

        {!match ? (
          <section id="live-centre" className="section-block" data-testid="live-centre-section">
            <div className="section-heading"><div><span className="eyebrow">LIVE CENTRE</span><h2>Choose a match</h2><p>Scores, form and moments worth following.</p></div><button className="button button-secondary" onClick={refresh} disabled={refreshMutation.isPending} data-testid="refresh-matches-button"><RefreshCw className={refreshMutation.isPending ? "spin" : ""} size={15} /> {refreshMutation.isPending ? "Refreshing" : "Refresh scores"}</button></div>
            {matchesQuery.isPending ? <div className="match-grid" data-testid="matches-loading-grid">{[1, 2, 3].map((item) => <div className="match-card skeleton-card" key={item} />)}</div> : matches.length ? <div className="match-grid" data-testid="match-grid">{matches.map((item) => { const kind = statusKind(item); return <button className={`match-card match-card-${kind}`} key={item.id} onClick={() => openMatch(item)} data-testid={`match-card-${item.id}`}><div className="match-card-top"><span className={`status-pill status-${kind}`}><span /> {statusLabel(item)}</span><span className="format-label">{(item.matchType || "CRICKET").toUpperCase()}</span></div><div className="match-date"><CalendarDays size={13} /> {item.date || "Date unavailable"}</div><h3>{item.name}</h3><div className="match-score-line"><span>{formatScore(item.score)}</span><ArrowUpRight size={15} /></div><div className="match-card-footer"><span>{item.venue || "Venue unavailable"}</span><span>Open match centre <ChevronRight size={13} /></span></div></button>; })}</div> : <EmptyState loading={matchesQuery.isFetching} error={matchError} onRefresh={refresh} />}
            <p className="data-note" data-testid="match-feed-note"><Clock3 size={13} /> Scores depend on provider coverage and may be delayed.</p>
          </section>
        ) : (
          <>
            <button className="back-button" onClick={closeMatch} data-testid="back-to-matches-button"><ArrowLeft size={15} /> All matches</button>
            <section className="section-block match-centre-block" data-testid="match-centre-section">
              <div className="section-heading"><div><span className="eyebrow">MATCH CENTRE · {(match.matchType || "CRICKET").toUpperCase()}</span><h2>{match.name}</h2><p>One place for the score, story and next moment.</p></div><button className="button button-secondary" onClick={() => scorecardQuery.refetch()} disabled={scorecardQuery.isFetching} data-testid="refresh-scorecard-button"><RefreshCw className={scorecardQuery.isFetching ? "spin" : ""} size={15} /> Refresh scorecard</button></div>
              <div className="match-meta-row"><span><MapPin size={14} /> {match.venue || "Venue unavailable"}</span><span><CalendarDays size={14} /> {match.date || "Date unavailable"}</span><span className={`status-pill status-${statusKind(match)}`}><span /> {statusLabel(match)}</span></div>
              <div className="score-hero" data-testid="score-banner">{(teams.length ? teams : ["Team 1", "Team 2"]).map((team, index) => { const teamScore = innings.find((item) => String(item.inning || "").toLowerCase().includes(team.toLowerCase())); return <div className="team-score-block" key={`${team}-${index}`}><TeamMark name={team} image={teamImage(team)} /><div><span>{team}</span><strong>{teamScore ? `${teamScore.r ?? "—"}/${teamScore.w ?? "—"}` : "—"}</strong><small>{teamScore ? `${teamScore.o ?? "—"} overs` : "Score not available"}</small></div></div>; })}<div className="score-result"><span className="eyebrow">MATCH STATUS</span><strong>{scorecard?.status || match.status || "Status unavailable"}</strong></div></div>
              <div className="match-facts"><div><span className="eyebrow">TOSS WINNER</span><strong>{scorecard?.tossWinner || "Not available"}</strong></div><div><span className="eyebrow">DECISION</span><strong>{scorecard?.tossChoice || "Not available"}</strong></div><div><span className="eyebrow">SERIES</span><strong>{match.series_id ? "Series details available" : "Not available"}</strong></div></div>
            </section>

            <section className="section-block" data-testid="scorecard-section"><div className="section-heading"><div><span className="eyebrow">DETAILED INNINGS</span><h2>Scorecard</h2><p>Every run, wicket and over in focus.</p></div><span className="provider-badge"><CircleDot size={13} /> Cricket data</span></div>{scorecardQuery.isPending ? <div className="loading-state" data-testid="scorecard-loading"><LoaderCircle className="spin" size={20} /><span>Loading detailed scorecard…</span></div> : scorecardQuery.error ? <div className="inline-empty error-inline" data-testid="scorecard-error"><CircleAlert size={20} /><div><strong>Detailed scorecard unavailable</strong><p>{friendlyError(scorecardQuery.error, "The provider did not return detailed tables for this match.")} Basic match scores remain available above.</p></div></div> : !scorecard?.scorecard?.length ? <div className="inline-empty" data-testid="scorecard-unavailable"><BarChart3 size={22} /><div><strong>Detailed scorecard unavailable</strong><p>The provider did not return batting and bowling tables for this match.</p></div></div> : <div data-testid="scorecard-tables">{scorecard.scorecard.map((inningsItem, index) => <ScoreTable key={`${inningsItem.inning || "innings"}-${index}`} innings={inningsItem} score={innings[index]} index={index} />)}</div>}</section>

            <section className="section-block analysis-block" data-testid="analysis-section"><div className="section-heading"><div><span className="eyebrow"><Sparkles size={13} /> MATCH INSIGHTS</span><h2>AI Match Analysis</h2><p>Get a clear read on batting, bowling, pressure and the reasons behind the result.</p></div><span className="ai-badge"><Sparkles size={13} /> AI powered</span></div><button className="analysis-button" onClick={() => { setAnalysis(""); setAnalysisError(""); analysisMutation.mutate(); }} disabled={analysisMutation.isPending} data-testid="analyze-match-button"><span className="analysis-button-icon"><Sparkles size={18} /></span><span><strong>{analysisMutation.isPending ? "Reading the match…" : "Analyze this match"}</strong><small>{analysisMutation.isPending ? "Building your cricket brief" : "Turn the score into a story"}</small></span><ArrowUpRight size={17} /></button>{analysisMutation.isPending && <div className="analysis-loading" data-testid="analysis-loading"><span className="pulse-mark"><Sparkles size={15} /></span><span>MatchMitra AI is reviewing the momentum, matchups and key performances…</span></div>}{analysisError && <div className="inline-empty error-inline" data-testid="analysis-error"><CircleAlert size={20} /><div><strong>Analysis unavailable right now</strong><p>{analysisError}</p></div></div>}{analysis && <AnalysisReport analysis={analysis} />}</section>

            <section id="quiz-arena" className="section-block quiz-section" data-testid="quiz-section"><div className="section-heading"><div><span className="eyebrow">PLAY THE MATCH</span><h2>Quiz Arena</h2><p>Put your match knowledge on the board.</p></div><span className="ai-badge"><Sparkles size={13} /> AI powered</span></div><div className="selected-match"><TeamMark name={teams[0] || "Match"} image={teams[0] ? teamImage(teams[0]) : undefined} small /><div><span className="eyebrow">QUIZ FOR SELECTED MATCH</span><strong>{match.name}</strong><small>{match.status || "Match details unavailable"}</small></div></div><label className="field-label" htmlFor="nickname">Player name</label><div className="name-field"><UserRound size={16} /><input id="nickname" value={nickname} maxLength={24} onChange={(event) => setNickname(event.target.value)} data-testid="quiz-player-name-input" /></div><button className="button button-primary full-width" onClick={() => quizMutation.mutate()} disabled={quizMutation.isPending} data-testid="generate-quiz-button"><Sparkles size={15} /> {quizMutation.isPending ? "Generating quiz" : "Generate AI quiz"}</button>{round && <div className="quiz-content" data-testid="quiz-content"><div className="quiz-title-row"><div><span className="eyebrow">MATCH CHALLENGE</span><h3>How closely were you watching?</h3></div><span className="question-count">{round.questions?.length || 0} questions</span></div>{(round.questions || []).map((question, index) => <article className="quiz-question" key={question.id} data-testid={`quiz-question-${index + 1}`}><span className="eyebrow">QUESTION {String(index + 1).padStart(2, "0")}</span><h4>{question.question}</h4><div className="quiz-options">{question.options.map((option, optionIndex) => <button key={`${question.id}-${optionIndex}`} disabled={Boolean(done[question.id])} className={Number(chosen[question.id]) === optionIndex ? "picked" : ""} onClick={() => setChosen((current) => ({ ...current, [question.id]: optionIndex }))} data-testid={`quiz-option-${index + 1}-${optionIndex + 1}`}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}</button>)}</div>{!done[question.id] ? <button className="submit-answer" disabled={chosen[question.id] === undefined || answerMutation.isPending} onClick={() => answerMutation.mutate(question)} data-testid={`submit-answer-${index + 1}`}>Submit answer <ArrowUpRight size={14} /></button> : <div className={`answer-result ${done[question.id].correct ? "answer-correct" : "answer-incorrect"}`} data-testid={`answer-result-${index + 1}`}><Check size={16} /><span><strong>{done[question.id].correct ? "Correct! +100 points" : "Incorrect · 0 points"}</strong><small>{done[question.id].explanation}</small></span></div>}</article>)}</div>}</section>
          </>
        )}

        <section id="leaderboard" className="section-block leaderboard-section" data-testid="leaderboard-section"><div className="section-heading"><div><span className="eyebrow">FAN RANKINGS</span><h2>Leaderboard</h2><p>Every good call earns its place.</p></div><Trophy className="heading-icon" size={24} /></div>{leaders.length ? <div className="leaderboard-list" data-testid="leaderboard-list">{leaders.map((leader, index) => <div className={`leader-row ${index === 0 ? "leader-first" : ""}`} key={`${leader.nickname}-${index}`}><span className="rank-number">{String(index + 1).padStart(2, "0")}</span><span className="rank-avatar">{initials(leader.nickname)}</span><strong>{leader.nickname}</strong><span className="rank-points">{leader.points} <small>pts</small></span></div>)}</div> : <div className="leaderboard-empty" data-testid="leaderboard-empty"><Trophy size={20} /><span>No scores yet. Complete a quiz to appear here.</span></div>}</section>
      </main>

      <footer className="site-footer" data-testid="site-footer"><div className="footer-brand"><span className="brand-mark"><CircleDot size={17} /></span><strong>MatchMitra</strong></div><span>Educational prototype · No betting or cash prizes</span><span>Made for the love of the game</span></footer>
      <ChatWidget />
    </div>
  );
}

export default function App() {
  return <Routes><Route path="/" element={<Home />} /></Routes>;
}
