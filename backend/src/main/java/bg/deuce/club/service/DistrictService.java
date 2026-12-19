package bg.deuce.club.service;

import bg.deuce.club.domain.District;
import bg.deuce.club.domain.DistrictNotFoundException;
import bg.deuce.club.domain.DistrictSummary;
import bg.deuce.club.repository.DistrictRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads the districts players can choose from. */
@Service
public class DistrictService {

  private final DistrictRepository districts;

  public DistrictService(DistrictRepository districts) {
    this.districts = districts;
  }

  @Transactional(readOnly = true)
  public List<DistrictSummary> listAll() {
    return districts.findAllByOrderByNameAsc().stream().map(DistrictSummary::from).toList();
  }

  @Transactional(readOnly = true)
  public District getById(Long id) {
    return districts.findById(id).orElseThrow(() -> new DistrictNotFoundException(id));
  }
}
