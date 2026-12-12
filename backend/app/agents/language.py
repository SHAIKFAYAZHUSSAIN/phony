from __future__ import annotations

import re
from collections import Counter
from app.models.schemas import GrammarCorrection, LanguageAnalysisResult, TurnSubmission
from app.services.scoring import clamp_score, score_to_level

COMMON_GRAMMAR_FIXES: list[tuple[str, str, str]] = [
    (r"\bi am having\b", "I have", "Prefer simple 'I have' instead of continuous 'am having' for skills or traits."),
    (r"\bmore better\b", "much better", "'Better' is already comparative; pair it with 'much' instead of 'more'."),
    (r"\bdiscuss about\b", "discuss", "'Discuss' takes a direct object without 'about'."),
    (r"\brevert back\b", "reply / respond", "'Revert' already means return; use 'reply' or 'get back to you'."),
    (r"\bmyself ([A-Z][a-z]+)\b", r"I am \1", "Introduce yourself with 'I am ...' or 'My name is ...' rather than 'Myself ...'."),
    (r"\bdidn't knew\b", "didn't know", "After 'didn't', use the base verb 'know'."),
    (r"\bwas went\b", "went", "Use simple past 'went' without 'was'."),
    (r"\bpeoples\b", "people", "'People' is already plural in this context."),
]

STOPWORDS = {
    "i", "the", "a", "an", "and", "or", "to", "in", "of", "for", "on", "with", "is",
    "was", "are", "were", "it", "that", "this", "my", "we", "our", "you", "as", "at", "be",
}

PHRASE_UPGRADES: dict[str, str] = {
    "did a project": "led / built a project",
    "very good": "effective / well-structured",
    "helped the team": "collaborated with teammates to deliver",
    "got a problem": "encountered a bottleneck",
    "made it fast": "improved latency / cut load time",
    "worked hard": "took ownership and stayed consistent",
}


def analyze_language(turns: list[TurnSubmission]) -> LanguageAnalysisResult:
    """
    Evaluates grammar, sentence variety, and vocabulary clarity.
    Explicitly avoids accent penalties and judges intelligibility only.
    """
    combined = " ".join(t.transcript.strip() for t in turns if t.transcript.strip())
    words = re.findall(r"[A-Za-z']+", combined.lower())
    sentences = [s.strip() for s in re.split(r"[.!?]+", combined) if s.strip()]

    corrections: list[GrammarCorrection] = []
    for pattern, replacement, reason in COMMON_GRAMMAR_FIXES:
        match = re.search(pattern, combined, flags=re.IGNORECASE)
        if match:
            snippet = match.group(0)
            fixed = re.sub(pattern, replacement, snippet, flags=re.IGNORECASE)
            corrections.append(GrammarCorrection(original=snippet, corrected=fixed, reason=reason))

    content_words = [w for w in words if w not in STOPWORDS and len(w) > 2]
    unique_ratio = len(set(content_words)) / max(1, len(content_words))
    counts = Counter(content_words)
    repeated_words = [word for word, cnt in counts.most_common(4) if cnt >= 4]

    stronger_phrases: list[str] = []
    lowered = combined.lower()
    for weak, strong in PHRASE_UPGRADES.items():
        if weak in lowered:
            stronger_phrases.append(f"Replace '{weak}' with '{strong}'")
    if not stronger_phrases:
        stronger_phrases.append("Use active impact verbs such as 'built', 'measured', 'resolved', and 'coordinated'.")

    avg_sentence_len = len(words) / max(1, len(sentences))
    sentence_variety = 74.0
    if len(sentences) >= 3:
        sentence_variety += 10.0
    if 10 <= avg_sentence_len <= 22:
        sentence_variety += 8.0
    elif avg_sentence_len > 34:
        sentence_variety -= 10.0

    vocab_level = "Intermediate"
    if unique_ratio >= 0.68 and len(content_words) >= 35:
        vocab_level = "Strong & Varied"
    elif unique_ratio < 0.45 or len(content_words) < 18:
        vocab_level = "Foundational"

    score = 78.0
    score -= min(18, len(corrections) * 5)
    score += 8 if unique_ratio >= 0.62 else (-6 if unique_ratio < 0.45 else 0)
    score -= min(10, len(repeated_words) * 3)
    if len(words) < 20:
        score -= 16

    final_score = clamp_score(score)
    level = score_to_level(final_score)
    evidence_line = (
        f"Vocabulary rated '{vocab_level}' ({round(unique_ratio * 100)}% unique content words), "
        f"with {len(corrections)} grammar refinement(s) spotted."
    )

    return LanguageAnalysisResult(
        grammar_corrections=corrections[:5],
        vocabulary_level=vocab_level,
        sentence_variety_score=round(clamp_score(sentence_variety), 1),
        stronger_phrases=stronger_phrases[:4],
        repeated_words=repeated_words,
        score=final_score,
        level=level,
        evidence_line=evidence_line,
    )
