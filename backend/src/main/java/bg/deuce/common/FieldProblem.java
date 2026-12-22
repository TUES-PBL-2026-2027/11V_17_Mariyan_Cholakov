package bg.deuce.common;

/**
 * One thing wrong with one field of a request. The code is stable, so the frontend can translate
 * it. The rejected value is left out on purpose: it can be a password.
 */
public record FieldProblem(String field, String code, String message) {}
