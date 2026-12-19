package bg.deuce.club.repository;

import bg.deuce.club.domain.Club;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClubRepository extends JpaRepository<Club, Long> {

  // CAST gives Postgres a type for the parameter; a bare null in ":districtId IS NULL" would be
  // sent untyped and fail. The join fetch loads each club's district in the same query, so
  // reading it later cannot trigger one extra query per club.
  @Query(
      """
      SELECT c FROM Club c LEFT JOIN FETCH c.district d
      WHERE CAST(:districtId AS long) IS NULL OR d.id = :districtId
      ORDER BY c.name ASC
      """)
  List<Club> findByOptionalDistrict(@Param("districtId") Long districtId);
}
