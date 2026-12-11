"""Rerun the local fixture seed that Docker Compose runs on startup."""

import argparse
import subprocess
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", default="quizmate-phase12", help="Local Docker Compose project name")
    args = parser.parse_args()

    docker = ["docker", "--host", "unix:///var/run/docker.sock"]
    containers = subprocess.run(
        [*docker, "ps", "-q",
         "--filter", f"label=com.docker.compose.project={args.project}",
         "--filter", "label=com.docker.compose.service=db",
         "--filter", "ancestor=postgres:16-alpine"],
        check=True, capture_output=True, text=True,
    ).stdout.split()
    if len(containers) != 1:
        parser.error(f"Expected one running local PostgreSQL container for {args.project!r}.")

    with Path(__file__).with_suffix(".sql").open("rb") as seed:
        subprocess.run(
            [*docker, "exec", "-i", containers[0], "psql",
             "-X", "-qAt", "-U", "quizmate", "-d", "quizmate_dev", "-v", "ON_ERROR_STOP=1"],
            check=True, stdin=seed,
        )


if __name__ == "__main__":
    main()
