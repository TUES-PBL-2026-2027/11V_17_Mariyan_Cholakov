package bg.deuce.club;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads the clubs players can pick for a game. */
@Service
public class ClubService {

  private final ClubRepository clubs;

  public ClubService(ClubRepository clubs) {
    this.clubs = clubs;
  }

  /** All clubs when {@code districtId} is null, otherwise only those in that district. */
  @Transactional(readOnly = true)
  public List<Club> list(Long districtId) {
    return clubs.findByOptionalDistrict(districtId);
  }

  @Transactional(readOnly = true)
  public Club getById(Long id) {
    return clubs.findById(id).orElseThrow(() -> new ClubNotFoundException(id));
  }
}
