package bg.deuce.club;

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
  public List<District> listAll() {
    return districts.findAllByOrderByNameAsc();
  }

  @Transactional(readOnly = true)
  public District getById(Long id) {
    return districts.findById(id).orElseThrow(() -> new DistrictNotFoundException(id));
  }
}
