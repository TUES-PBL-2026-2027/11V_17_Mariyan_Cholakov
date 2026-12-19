package bg.deuce.group.domain;

/** Published inside the deleting transaction, so other features can tidy up with it. */
public record GroupDeletedEvent(Long groupId) {}
