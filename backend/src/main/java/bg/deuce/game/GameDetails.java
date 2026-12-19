package bg.deuce.game;

import java.util.List;

/** A game with its club's name and the players in it. */
public record GameDetails(GamePost game, String clubName, List<ParticipantResponse> players) {}
