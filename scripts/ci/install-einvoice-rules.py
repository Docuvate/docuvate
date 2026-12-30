#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Fetches the official e-invoice rules the worker validates with.

They are not part of this repository: they come from Maven Central, where the phive project
publishes the schemas and the compiled Schematron of CEN, KoSIT, FeRD and OpenPeppol. Every
archive is pinned by its SHA-256. Licences: THIRD_PARTY_NOTICES.md.

Usage: install-einvoice-rules.py <target directory> [download cache]
       install-einvoice-rules.py --check-updates

Updating the rules: `--check-updates` (run nightly) names newer releases. Raise the version here,
run the installer (a checksum mismatch prints the new checksum), adjust the version patterns and
`rule_sets.py`, and run the worker's e-invoice tests.
"""

from __future__ import annotations

import hashlib
import io
import re
import shutil
import sys
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

MAVEN = "https://repo1.maven.org/maven2/com/helger"
RELEASE = "5.1.4"


def _phive(name: str) -> str:
    return f"phive/rules/phive-rules-{name}/{RELEASE}/phive-rules-{name}-{RELEASE}.jar"


# (path on Maven Central, SHA-256, members to keep: pattern -> target)
ARCHIVES: list[tuple[str, str, dict[str, str]]] = [
    (
        _phive("en16931"),
        "1c11721e2318ccbeac914573afc4c66f25ee038761ba25ba28e9b3f3d79b68c6",
        {r"external/schematron/(1\.3\.1[67])/(cii|ubl)/(.+\.xslt)": r"schematron/cen/\1/\2/\3"},
    ),
    (
        _phive("xrechnung"),
        "714938b8bc23271ff5c83e4a780edb79c1da94099fe98a02d81a687289c1ed93",
        {r"external/schematron/3\.0\.2/(.+\.xslt)": r"schematron/xrechnung/\1"},
    ),
    (
        _phive("zugferd"),
        "38f7cb83a80577ef1a0565e7f88383c4a2154cf12acde9c3360d7fa0a0d93df3",
        {
            r"external/schematron/(2\.5\.2|2\.6)/(.+\.(xslt|xml))": r"schematron/zugferd/\1/\2",
            r"external/schemas/(2\.5\.2|2\.6)/(.+\.xsd)": r"xsd/zugferd/\1/\2",
        },
    ),
    (
        _phive("peppol"),
        "5dab1a97c1dc2cfb0781c45aa7fc7555d49d49deac9b3c617a5b13e8fb8c6ee7",
        {
            r"external/schematron/openpeppol/2026\.11/xslt/((CEN|PEPPOL)-EN16931-UBL\.xslt)": (
                r"schematron/peppol/\1"
            )
        },
    ),
    (
        "ubl/ph-ubl21/10.3.0/ph-ubl21-10.3.0.jar",
        "db436470906c784987d3a3cc509ce7c954a1e0d4423cc9c0fc6b22cdbcb6df6f",
        {r"external/schemas/ubl21/((common|maindoc)/.+\.xsd)": r"xsd/ubl/\1"},
    ),
    (
        "xsd/ph-xsds-ccts-cct-schemamodule/4.1.2/ph-xsds-ccts-cct-schemamodule-4.1.2.jar",
        "bbdcb874e9a4f56d80b22ddcbdb218aa258825a208c522a3fbf772af188a0c7e",
        {r"schemas/(CCTS_CCT_SchemaModule\.xsd)": r"xsd/ubl/common/\1"},
    ),
    (
        "xsd/ph-xsds-xmldsig/4.1.2/ph-xsds-xmldsig-4.1.2.jar",
        "735bc87176ef0ca9ffc2b8961fca66ab619e10bb33ea56bfa97f607d81fdfe0c",
        {r"schemas/(xmldsig-core-schema\.xsd)": r"xsd/ubl/common/\1"},
    ),
    (
        "xsd/ph-xsds-xades132/4.1.2/ph-xsds-xades132-4.1.2.jar",
        "9ed38ea5fb3609244ae671a29913734950137847e3719c4c1725d30fccd69ac8",
        {r"schemas/(XAdES01903v132-201601\.xsd)": r"xsd/ubl/common/\1"},
    ),
    (
        "xsd/ph-xsds-xades141/4.1.2/ph-xsds-xades141-4.1.2.jar",
        "99f54472768cde661e29e16166d67b600b66f86d2d731c0b49580a61feb4bfa7",
        {r"schemas/(XAdES01903v141-201601\.xsd)": r"xsd/ubl/common/\1"},
    ),
    (
        "cii/ph-cii-d16b/10.1.0/ph-cii-d16b-10.1.0.jar",
        "96de61ced70a5ceb1bcc97dc54f5bb102c3527d7bc27abd1e6a507ed6ade64d5",
        {r"external/schemas/d16b/(.+\.xsd)": r"xsd/cii/\1"},
    ),
]
LICENCE_FILES = re.compile(r"(META-INF/)?(LICENSE|NOTICE)[^/]*")


def fetch(path: str, sha256: str, cache: Path | None) -> bytes:
    cached = cache / path.rsplit("/", 1)[1] if cache else None
    if cached and cached.is_file() and hashlib.sha256(cached.read_bytes()).hexdigest() == sha256:
        return cached.read_bytes()
    for attempt in range(5):
        try:
            with urllib.request.urlopen(f"{MAVEN}/{path}", timeout=120) as response:
                data: bytes = response.read()
            break
        except (urllib.error.URLError, TimeoutError):
            # Maven Central throttles shared build machines.
            if attempt == 4:
                raise
            time.sleep(10 * 2**attempt)
    if hashlib.sha256(data).hexdigest() != sha256:
        actual = hashlib.sha256(data).hexdigest()
        raise SystemExit(f"checksum mismatch: {path}\nexpected {sha256}\nactual   {actual}")
    if cached:
        write(cached, data)
    return data


def write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


# UBL imports these by namespace only; lxml has to be told the file.
IMPORTS = {
    "UBL-UnqualifiedDataTypes-2.1.xsd": {
        "urn:un:unece:uncefact:data:specification:CoreComponentTypeSchemaModule:2": (
            "CCTS_CCT_SchemaModule.xsd"
        )
    },
    "UBL-SignatureAggregateComponents-2.1.xsd": {
        "http://www.w3.org/2000/09/xmldsig#": "xmldsig-core-schema.xsd",
        "http://uri.etsi.org/01903/v1.3.2#": "XAdES01903v132-201601.xsd",
        "http://uri.etsi.org/01903/v1.4.1#": "XAdES01903v141-201601.xsd",
    },
}


def link_imports(common: Path) -> None:
    for name, imports in IMPORTS.items():
        text = (common / name).read_text(encoding="utf-8")
        for namespace, location in imports.items():
            text, count = re.subn(
                rf'(namespace="{re.escape(namespace)}")\s*/>',
                rf'\1 schemaLocation="{location}"/>',
                text,
            )
            if count != 1:
                raise SystemExit(f"UBL schema changed: import of {namespace} not found")
        (common / name).write_text(text, encoding="utf-8")


def newer_releases() -> list[str]:
    """The pinned archives for which Maven Central has a later release."""
    newer: list[str] = []
    for path, _, _ in ARCHIVES:
        artifact, pinned = path.rsplit("/", 2)[0], path.rsplit("/", 2)[1]
        with urllib.request.urlopen(f"{MAVEN}/{artifact}/maven-metadata.xml", timeout=60) as answer:
            found = re.search(r"<release>([^<]+)</release>", answer.read().decode())
        if found is None:
            raise SystemExit(f"no release listed: {artifact}")
        if found.group(1) != pinned:
            newer.append(f"{artifact}: {pinned} -> {found.group(1)}")
    return newer


def install(target: Path, cache: Path | None = None) -> None:
    shutil.rmtree(target, ignore_errors=True)
    for path, sha256, members in ARCHIVES:
        archive = zipfile.ZipFile(io.BytesIO(fetch(path, sha256, cache)))
        name = path.rsplit("/", 1)[1].removesuffix(".jar")
        found = dict.fromkeys(members, False)
        for member in archive.namelist():
            if ".." in member or member.endswith("/"):
                continue
            if LICENCE_FILES.fullmatch(member):
                write(target / "licences" / name / Path(member).name, archive.read(member))
            for pattern, out in members.items():
                if match := re.fullmatch(pattern, member):
                    write(target / match.expand(out), archive.read(member))
                    found[pattern] = True
        if not all(found.values()):
            raise SystemExit(f"files missing in {name}")
    link_imports(target / "xsd/ubl/common")


if __name__ == "__main__":
    if sys.argv[1:] == ["--check-updates"]:
        if newer := newer_releases():
            raise SystemExit("Newer e-invoice rules:\n" + "\n".join(newer))
        raise SystemExit(0)
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    install(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) == 3 else None)
