package bg.deuce.match.domain;

import java.time.Instant;

/**
 * How a dispute ended: the entered score stands, the proposed one replaces it, or none counts. Each
 * outcome knows what it does to the match; the match's state refuses it if the match is not
 * disputed.
 */
public enum DisputeResolution {
  KEPT_SCORE {
    @Override
    public void applyTo(Match match, Dispute dispute, Instant now) {
      match.resolve(null, now);
    }
  },
  USED_PROPOSAL {
    @Override
    public void applyTo(Match match, Dispute dispute, Instant now) {
      match.resolve(dispute.requireProposal(), now);
    }
  },
  VOIDED {
    @Override
    public void applyTo(Match match, Dispute dispute, Instant now) {
      match.voidMatch();
    }
  };

  public abstract void applyTo(Match match, Dispute dispute, Instant now);
}
