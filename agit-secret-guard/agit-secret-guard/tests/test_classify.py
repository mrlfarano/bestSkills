#!/usr/bin/env python3
"""The classifier is the only risky logic here: a false positive registers an ordinary
string and turns every later mention of it into a placeholder. Nothing below touches the
vault or agit. Run: python3 tests/test_classify.py
"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "hooks"))

import secret_guard as sg          # noqa: E402
import agit_secret_hook as hook    # noqa: E402


class Judge(unittest.TestCase):
    def ok(self, key, value):
        decide, reason = sg.judge(key, value)
        self.assertTrue(decide, f"{key} should register, got: {reason}")

    def no(self, key, value):
        decide, _ = sg.judge(key, value)
        self.assertFalse(decide, f"{key}={value!r} should NOT register")

    def test_registers_real_secrets(self):
        self.ok("ADMIN_PASSWORD", "purple monkey dishwasher")
        self.ok("STRIPE_SECRET_KEY", "sk_test_51NxAbCdEfGhIjKlMnOpQr")
        self.ok("DATABASE_URL", "postgres://admin:correct-horse@db:5432/app")
        self.ok("jwt.signingKey", "a9f3c1d0e7b4a2f8c6")

    def test_skips_noise(self):
        self.no("PORT", "3000")
        self.no("NODE_ENV", "development")
        self.no("INTERNAL_HOST", "events-db.corp.lan")
        self.no("LOG_PATH", "/var/log/app.log")
        self.no("DB_PASSWORD", "your-password-here")
        self.no("DB_PASSWORD", "changeme")
        self.no("ADMIN_PASSWORD", "${ADMIN_PW}")
        self.no("NEXT_PUBLIC_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9")
        self.no("API_KEY", "abc123")          # 6 bytes: a short rule matches everywhere
        self.no("SESSION_TIMEOUT", "3600")

    def test_inline_password_is_a_second_literal(self):
        match = sg.URL_CREDS.match("postgres://admin:correct-horse@db:5432/app")
        self.assertEqual(match.group("pw"), "correct-horse")


class Prompt(unittest.TestCase):
    def test_exact_values_are_auto_registerable(self):
        for prompt in (
            "my new staging password is velvet-anchor-thistle-21, note it",
            'the admin password is "copper lantern thicket" ok?',
            "set ADMIN_PASSWORD=gravel-harbor-plume-19 in the env file",
        ):
            auto, manual = hook.candidates(prompt)
            self.assertEqual(len(auto), 1, prompt)
            self.assertEqual(manual, [], prompt)

    def test_unquoted_passphrase_goes_to_the_agent(self):
        auto, manual = hook.candidates("the admin password is purple monkey dishwasher")
        self.assertEqual(auto, [])
        self.assertEqual(len(manual), 1)

    def test_quiet_when_there_is_nothing_to_protect(self):
        for prompt in (
            "add a dark mode toggle to the settings page",
            "set DB_PASSWORD=your-password-here for now",
            "NEXT_PUBLIC_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9 is fine to commit",
            "the port is 5432 and the timeout is 30 seconds",
        ):
            self.assertEqual(hook.candidates(prompt), ([], []), prompt)

    def test_label_drops_filler_words(self):
        auto, _ = hook.candidates("my new staging password is velvet-anchor-thistle-21")
        self.assertEqual(auto[0][1], "prompt-staging-password")

    def test_never_leaks_a_value_into_a_label(self):
        auto, _ = hook.candidates("the api key is zebra-lantern-quarry-88")
        self.assertNotIn("zebra", auto[0][1])


if __name__ == "__main__":
    unittest.main(verbosity=2)
