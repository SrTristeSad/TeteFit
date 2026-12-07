"""Strict, idempotent migration of an upstream patch across known versions."""

def migrate_text(source, original, target, *legacy):
    if source.count(target) == 1:
        return source
    if source.count(target) > 1:
        raise ValueError("duplicate final patch")
    # Legacy may contain the original as a substring. Prefer the full legacy block.
    for candidate in (*legacy, original):
        count = source.count(candidate)
        if count > 1:
            raise ValueError("ambiguous migration anchor")
        if count == 1:
            return source.replace(candidate, target, 1)
    raise ValueError("no recognized patch anchor")
