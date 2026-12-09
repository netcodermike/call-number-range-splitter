from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
SPEC = json.loads((ROOT / "check.json").read_text(encoding="utf-8"))


def command():
    bash = "bash"
    if os.name == "nt" and "{bash}" in SPEC["command"]:
        git = shutil.which("git")
        if not git:
            raise RuntimeError("Install Git Bash for the Windows shell verification.")
        bash = str(Path(git).resolve().parents[1] / "bin" / "bash.exe")
    runtimes = {"{bash}": bash, "{python}": sys.executable}
    return [runtimes.get(part, part) for part in SPEC["command"]]


def run(arguments):
    return subprocess.run([*command(), *arguments], cwd=ROOT, capture_output=True,
                          encoding="utf-8", timeout=45)


if __name__ == "__main__":
    sample = run(SPEC["sample"])
    assert sample.returncode == 0, sample.stderr
    report = json.loads(sample.stdout)
    assert report == {"entryCount": 10, "target": 3, "sections": SPEC["expected"]}, report
    single_group_capacity = run(["sample.json", "1"])
    assert single_group_capacity.returncode == 0, single_group_capacity.stderr
    groups = json.loads(single_group_capacity.stdout)["sections"]
    assert [(group["count"], group["overTarget"]) for group in groups] == [(2, True), (1, False), (4, True), (2, True), (1, False)]
    tabular = run([*SPEC["sample"], "--tsv"])
    assert tabular.returncode == 0 and tabular.stdout.splitlines()[2] == "2\tML 1\tML 4\tML\t4\ttrue", tabular.stdout
    with TemporaryDirectory() as staging:
        copy = Path(staging) / "copy.json"
        copy.write_text((ROOT / "sample.json").read_text(encoding="utf-8"), encoding="utf-8-sig")
        bom = run([str(copy), "3"])
        assert bom.returncode == 0 and bom.stdout == sample.stdout, bom.stderr
        copy.write_bytes(b'[{"prefix":"QA","label":"QA \xff"}]')
        malformed = run([str(copy), "3"])
        assert malformed.returncode == 2 and malformed.stderr, malformed.stdout
    invalid = run(SPEC["invalid"])
    assert invalid.returncode == 2 and invalid.stderr, (invalid.stdout, invalid.stderr)
    print("Sample and invalid-input checks passed.")
