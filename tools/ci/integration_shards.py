#!/usr/bin/env python3
"""Print the `dotnet test --filter` expression for one integration-test shard.

Usage: integration_shards.py <shard 1..N> <N> [tests dir]

Each test class lives in its own file under the tests directory, named after the
class. Classes are spread over the shards by file size (largest first, each to
the lightest shard), so the split is deterministic and roughly balanced.

Shards 1..N-1 list their classes explicitly. The last shard takes everything the
others do not, so a test class added anywhere in the project always runs in
exactly one shard, even before this script knows about it.
"""

import pathlib
import sys

NAMESPACE = "QuizMate.IntegrationTests.Tests"
DEFAULT_DIR = "backend/QuizMate.IntegrationTests/Tests"


def plan(tests_dir: pathlib.Path, total: int) -> list[list[str]]:
    files = sorted(tests_dir.glob("*.cs"))
    if not files:
        sys.exit(f"No test files found in {tests_dir}")
    sized = sorted(
        ((len(f.read_text(encoding="utf-8").splitlines()), f.stem) for f in files),
        key=lambda item: (-item[0], item[1]),
    )
    shards: list[list[str]] = [[] for _ in range(total)]
    weights = [0] * total
    for size, name in sized:
        lightest = min(range(total), key=lambda i: (weights[i], i))
        shards[lightest].append(name)
        weights[lightest] += size
    return [sorted(s) for s in shards]


def class_match(name: str, op: str) -> str:
    # The trailing dot stops `QuizTests` from also matching `QuizTestsExtra`.
    return f"FullyQualifiedName{op}{NAMESPACE}.{name}."


def filter_for(shards: list[list[str]], shard: int) -> str:
    if shard < len(shards):
        return "|".join(class_match(n, "~") for n in shards[shard - 1])
    others = [n for s in shards[:-1] for n in s]
    return "&".join(class_match(n, "!~") for n in others)


def main() -> None:
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    shard, total = int(sys.argv[1]), int(sys.argv[2])
    if total < 2 or not 1 <= shard <= total:
        sys.exit("Need 2 or more shards and 1 <= shard <= total.")
    tests_dir = pathlib.Path(sys.argv[3] if len(sys.argv) == 4 else DEFAULT_DIR)
    print(filter_for(plan(tests_dir, total), shard))


if __name__ == "__main__":
    main()
