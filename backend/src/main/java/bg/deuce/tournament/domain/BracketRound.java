package bg.deuce.tournament.domain;

import java.util.List;

/** The matches of one round. */
public record BracketRound(int number, RoundName name, List<BracketMatch> matches) {}
