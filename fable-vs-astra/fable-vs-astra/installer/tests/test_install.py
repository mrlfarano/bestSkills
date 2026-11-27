"""Installer behavior tests. All installer writes use an in-memory filesystem."""
import contextlib
import io
import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import install


class MemoryFS:
    home = Path("/virtual/pack-test-home")

    def __init__(self, files=None):
        self.files = dict(files or {})
        self.links = set()

    def run(self, *args):
        real_read_text = Path.read_text
        memory = self

        def read_text(path, *a, **kw):
            if path in memory.files:
                return memory.files[path].decode("utf-8")
            return real_read_text(path, *a, **kw)

        class Writer(io.BytesIO):
            def __init__(self, path):
                super().__init__()
                self.path = path

            def __exit__(self, *args):
                memory.files[self.path] = self.getvalue()
                return super().__exit__(*args)

        def open_file(path, mode):
            if mode == "xb" and path in memory.files:
                raise FileExistsError(str(path))
            if mode not in ("wb", "xb"):
                raise AssertionError("Unexpected mode " + mode)
            return Writer(path)

        output = io.StringIO()
        with contextlib.ExitStack() as stack:
            stack.enter_context(patch.dict(os.environ, {"CODEX_HOME": "", "CLAUDE_CONFIG_DIR": ""}))
            stack.enter_context(patch.object(Path, "home", return_value=self.home))
            stack.enter_context(patch.object(Path, "exists", lambda p: p in self.files))
            stack.enter_context(patch.object(Path, "is_file", lambda p: p in self.files))
            stack.enter_context(patch.object(Path, "is_symlink", lambda p: p in self.links))
            stack.enter_context(patch.object(Path, "read_bytes", lambda p: self.files[p]))
            stack.enter_context(patch.object(Path, "read_text", read_text))
            stack.enter_context(patch.object(Path, "mkdir", lambda *a, **kw: None))
            stack.enter_context(patch.object(Path, "open", open_file))
            stack.enter_context(patch.object(Path, "unlink", lambda p: self.files.pop(p)))
            stack.enter_context(patch.object(install.os, "chmod", lambda *a: None))
            stack.enter_context(contextlib.redirect_stdout(output))
            stack.enter_context(contextlib.redirect_stderr(output))
            # Source assets are read before Path.open is mocked by using their cached content.
            stack.enter_context(patch.object(install, "asset_content", side_effect=lambda s, k: ASSETS[(s, k)]))
            result = install.main(list(args))
        return result, output.getvalue()


ASSETS = {
    (source, kind): install.asset_content(source, kind)
    for _, source, kind in install.targets("both", MemoryFS.home, MemoryFS.home / ".codex", MemoryFS.home / ".claude")
}


class InstallerTests(unittest.TestCase):
    def test_install_both_and_repeat(self):
        fs = MemoryFS()
        result, output = fs.run("install", "--tool", "both")
        self.assertEqual(result, 0, output)
        self.assertEqual(len(fs.files), 4)
        installed = dict(fs.files)
        self.assertEqual(fs.run("install", "--tool", "both")[0], 0)
        self.assertEqual(fs.files, installed)

    def test_preserve_existing_text_and_backup(self):
        path = MemoryFS.home / ".codex/AGENTS.md"
        original = b"Existing preference\r\nKeep approvals.\r\n"
        fs = MemoryFS({path: original})
        self.assertEqual(fs.run("install", "--tool", "codex")[0], 0)
        self.assertTrue(fs.files[path].startswith(original))
        backups = [p for p in fs.files if ".fable-astra-backup-" in p.name]
        self.assertEqual(len(backups), 1)
        self.assertEqual(fs.files[backups[0]], original)

    def test_uninstall_preserves_later_user_edits(self):
        path = MemoryFS.home / ".claude/CLAUDE.md"
        fs = MemoryFS({path: b"Existing rules\n"})
        fs.run("install", "--tool", "claude")
        fs.files[path] += b"\nLater user preference\n"
        result, output = fs.run("uninstall", "--tool", "claude")
        self.assertEqual(result, 0, output)
        self.assertIn(b"Existing rules", fs.files[path])
        self.assertIn(b"Later user preference", fs.files[path])
        self.assertNotIn(install.START.encode(), fs.files[path])
        self.assertNotIn(MemoryFS.home / ".claude/skills/fable-pack-audit/SKILL.md", fs.files)
        removed = dict(fs.files)
        fs.run("uninstall", "--tool", "claude")
        self.assertEqual(fs.files, removed)

    def test_edited_skill_blocks_all_writes(self):
        path = MemoryFS.home / ".agents/skills/astra-pack-audit/SKILL.md"
        fs = MemoryFS({path: b"User-owned skill"})
        original = dict(fs.files)
        self.assertEqual(fs.run("install", "--tool", "both")[0], 1)
        self.assertEqual(fs.files, original)

    def test_override_blocks_install(self):
        path = MemoryFS.home / ".codex/AGENTS.override.md"
        fs = MemoryFS({path: b"Active instructions"})
        original = dict(fs.files)
        self.assertEqual(fs.run("install", "--tool", "both")[0], 1)
        self.assertEqual(fs.files, original)

    def test_edited_block_is_preserved(self):
        fs = MemoryFS()
        fs.run("install", "--tool", "codex")
        path = MemoryFS.home / ".codex/AGENTS.md"
        fs.files[path] = fs.files[path].replace(b"Working preferences", b"My revised preferences")
        original = dict(fs.files)
        for action in ("install", "uninstall"):
            self.assertEqual(fs.run(action, "--tool", "codex")[0], 1)
            self.assertEqual(fs.files, original)

    def test_dry_run_writes_nothing(self):
        fs = MemoryFS()
        result, output = fs.run("install", "--tool", "both", "--dry-run")
        self.assertEqual(result, 0, output)
        self.assertEqual(fs.files, {})
        self.assertIn("Preview only", output)

    def test_symlink_destination_blocks(self):
        fs = MemoryFS()
        fs.links.add(MemoryFS.home / ".claude/CLAUDE.md")
        self.assertEqual(fs.run("install", "--tool", "claude")[0], 1)
        self.assertEqual(fs.files, {})

    def test_absent_uninstall_does_not_create_files(self):
        fs = MemoryFS()
        self.assertEqual(fs.run("uninstall", "--tool", "both")[0], 0)
        self.assertEqual(fs.files, {})

    def test_bad_markers_rejected(self):
        for text in (install.START, install.END, install.END + install.START,
                     install.START + install.END + install.START + install.END):
            with self.subTest(text=text), self.assertRaises(ValueError):
                install.merge_preferences(text, "payload")

    def test_custom_roots_and_skill_names(self):
        paths = install.targets("both", Path("/home/person"), Path("/custom/codex"), Path("/custom/claude"))
        self.assertEqual(paths[0][0], Path("/custom/claude/CLAUDE.md"))
        self.assertEqual(paths[2][0], Path("/custom/codex/AGENTS.md"))
        for destination, source, kind in paths:
            content = install.asset_content(source, kind)
            if kind.endswith("skill"):
                self.assertIn("name: " + destination.parent.name + "\n", content)

    def test_ready_text_has_no_placeholders(self):
        for name in ("fable/chat-instructions.txt", "astra/chat-instructions.txt"):
            content = (install.ROOT / name).read_text()
            self.assertLess(len(content), 1500)
            self.assertNotIn("<", content)
        for (source, kind), content in ASSETS.items():
            if kind == "preferences":
                self.assertNotIn("<", content, source)


if __name__ == "__main__":
    unittest.main()
