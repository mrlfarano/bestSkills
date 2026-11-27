"""Run with python3 -m unittest discover -s installer/tests -v. No model calls or edits."""
import json
import os
from pathlib import Path
import subprocess
import unittest


TESTS = Path(__file__).resolve().parent
ROOT = TESTS.parents[1]
FIXTURE = TESTS / "fixtures"
HOOK = ROOT / "fable/templates/.claude/hooks/protect-paths.sh"


class ProtectedPathsTests(unittest.TestCase):
    def invoke(self, payload, root=FIXTURE, cwd=FIXTURE):
        return subprocess.run(
            ["bash", str(HOOK)], input=payload, text=True,
            capture_output=True, cwd=cwd,
            env={**os.environ, "CLAUDE_PROJECT_DIR": str(root)},
        )

    def test_protected_spellings(self):
        for path in (
            "migrations/a.sql", "./migrations/a.sql",
            "src/../migrations/a.sql", "package-lock.json",
            str(FIXTURE / "migrations/a.sql"),
            str(FIXTURE) + "/./migrations/a.sql",
        ):
            with self.subTest(path=path):
                result = self.invoke(json.dumps({"tool_input": {"file_path": path}}))
                self.assertEqual(result.returncode, 2, result.stderr)

    def test_notebook_edit_uses_notebook_path(self):
        blocked = self.invoke(json.dumps({"tool_input": {"notebook_path": "migrations/a.ipynb"}}))
        self.assertEqual(blocked.returncode, 2, blocked.stderr)
        allowed = self.invoke(json.dumps({"tool_input": {"notebook_path": "src/a.ipynb"}}))
        self.assertEqual(allowed.returncode, 0, allowed.stderr)

    def test_unprotected_prefixes(self):
        for path in ("src/a.py", "migrations-old/a.sql", "package-lock.json.bak"):
            with self.subTest(path=path):
                result = self.invoke(json.dumps({"tool_input": {"file_path": path}}))
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_nested_working_directory(self):
        result = self.invoke(
            json.dumps({"tool_input": {"file_path": "../migrations/a.sql"}}),
            cwd=FIXTURE / ".claude",
        )
        self.assertEqual(result.returncode, 2, result.stderr)

    def test_invalid_payload_blocks(self):
        for payload in ("not json", "{}", "null", "[]", '{"tool_input": null}',
                        '{"tool_input": {"file_path": ""}}',
                        '{"tool_input": {"file_path": 42}}'):
            with self.subTest(payload=payload):
                self.assertEqual(self.invoke(payload).returncode, 2)

    def test_missing_configuration_blocks(self):
        result = self.invoke(
            json.dumps({"tool_input": {"file_path": "src/a.py"}}), root=TESTS,
        )
        self.assertEqual(result.returncode, 2, result.stderr)


if __name__ == "__main__":
    unittest.main()
