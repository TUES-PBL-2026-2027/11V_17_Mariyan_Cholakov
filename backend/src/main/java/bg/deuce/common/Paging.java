package bg.deuce.common;

/** Which page of a list to read, counted from 0, with every default filled in. */
public record Paging(int page, int size) {

  public static final int MIN_SIZE = 1;
  public static final int DEFAULT_SIZE = 20;
  public static final int MAX_SIZE = 50;

  // Far past the end of any real list, and low enough that the row offset still fits in an int,
  // which is what Hibernate takes.
  public static final int MAX_PAGE = 1_000_000;

  /** A null page means the first page and a null size means the default. */
  public static Paging of(Integer page, Integer size) {
    return new Paging(
        checked("page number", page == null ? 0 : page, new Limits(0, MAX_PAGE)),
        checked("page size", size == null ? DEFAULT_SIZE : size, new Limits(MIN_SIZE, MAX_SIZE)));
  }

  public int offset() {
    return page * size;
  }

  private static int checked(String what, int requested, Limits limits) {
    if (requested < limits.lowest() || requested > limits.highest()) {
      throw new InvalidPageException(
          "The %s must be between %d and %d".formatted(what, limits.lowest(), limits.highest()));
    }
    return requested;
  }

  private record Limits(int lowest, int highest) {}
}
