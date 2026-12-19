package bg.deuce.game;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

/** A game someone wants to play: where, when and for which levels. */
@Entity
@Table(name = "game_posts")
public class GamePost extends BaseEntity {

  // Same limit as the column size.
  public static final int NOTE_MAX_LENGTH = 300;

  @Column(name = "author_id", nullable = false, updatable = false)
  private Long authorId;

  // Null means the game is open to the whole city.
  @Column(name = "group_id")
  private Long groupId;

  @Column(name = "club_id", nullable = false)
  private Long clubId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private GameFormat format;

  @Column(name = "starts_at", nullable = false)
  private Instant startsAt;

  @Column(name = "ends_at", nullable = false)
  private Instant endsAt;

  @Column(name = "level_min", nullable = false)
  private BigDecimal levelMin;

  @Column(name = "level_max", nullable = false)
  private BigDecimal levelMax;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private GameStatus status;

  @Column(name = "court_booked", nullable = false)
  private boolean courtBooked;

  private String note;

  @Column(name = "share_code", nullable = false, updatable = false)
  private String shareCode;

  protected GamePost() {
    // Required by JPA.
  }

  /** The game must already have passed {@link GameRules#check}. */
  public static GamePost open(Long authorId, String shareCode, NewGame game) {
    var post = new GamePost();
    post.authorId = authorId;
    post.shareCode = shareCode;
    post.groupId = game.groupId();
    post.clubId = game.clubId();
    post.format = game.format();
    post.startsAt = game.startsAt();
    post.endsAt = game.endsAt();
    post.levelMin = game.levelMin();
    post.levelMax = game.levelMax();
    post.courtBooked = game.courtBooked();
    post.note = game.note();
    post.status = GameStatus.OPEN;
    return post;
  }

  public Long getAuthorId() {
    return authorId;
  }

  public Long getGroupId() {
    return groupId;
  }

  public Long getClubId() {
    return clubId;
  }

  public GameFormat getFormat() {
    return format;
  }

  public Instant getStartsAt() {
    return startsAt;
  }

  public Instant getEndsAt() {
    return endsAt;
  }

  public BigDecimal getLevelMin() {
    return levelMin;
  }

  public BigDecimal getLevelMax() {
    return levelMax;
  }

  public GameStatus getStatus() {
    return status;
  }

  public boolean isCourtBooked() {
    return courtBooked;
  }

  public String getNote() {
    return note;
  }

  public String getShareCode() {
    return shareCode;
  }
}
