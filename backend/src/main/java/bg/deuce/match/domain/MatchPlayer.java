package bg.deuce.match.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One player of a match and the side, 1 or 2, they played on. */
@Embeddable
public record MatchPlayer(
    @Column(name = "user_id", nullable = false) Long userId,
    @JdbcTypeCode(SqlTypes.SMALLINT) @Column(name = "side", nullable = false) int side) {}
