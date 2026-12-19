package bg.deuce.club.repository;

import bg.deuce.club.domain.District;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DistrictRepository extends JpaRepository<District, Long> {

  List<District> findAllByOrderByNameAsc();
}
