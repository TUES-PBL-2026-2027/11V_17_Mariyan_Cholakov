package bg.deuce.tournament.service;

import bg.deuce.tournament.domain.Bracket;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reading a tournament's bracket. */
@Service
public class BracketService {

  private final TournamentAccess access;
  private final BracketAssembler assembler;

  public BracketService(TournamentAccess access, BracketAssembler assembler) {
    this.access = access;
    this.assembler = assembler;
  }

  @Transactional(readOnly = true)
  public Bracket get(Long userId, Long tournamentId) {
    return assembler.assemble(access.find(userId, tournamentId), userId);
  }
}
