import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canonicalizePackageName,
  isValidPackageName,
  uriToPackageData,
} from "../../packaging-utils";

describe("canonicalizePackageName", () => {
  it("should return lower case", () => {
    assert.equal(canonicalizePackageName("ABC"), "abc");
  });
  it("should replace -, _, . with -", () => {
    assert.equal(canonicalizePackageName("pytest-pyodide"), "pytest-pyodide");
    assert.equal(canonicalizePackageName("ruamel.yaml"), "ruamel-yaml");
    assert.equal(
      canonicalizePackageName("pytest_benchmark"),
      "pytest-benchmark",
    );
    assert.equal(canonicalizePackageName("a_b-c.d"), "a-b-c-d");
  });
});

describe("isValidPackageName", () => {
  it("should accept bare package names", () => {
    assert.equal(isValidPackageName("jsonpointer"), true);
    assert.equal(isValidPackageName("ruamel.yaml"), true);
    assert.equal(isValidPackageName("pytest-pyodide"), true);
    assert.equal(isValidPackageName("a_b-c.d"), true);
  });
  it("should reject requirement specifiers and malformed names", () => {
    assert.equal(isValidPackageName("jsonpointer==3.0.0"), false);
    assert.equal(isValidPackageName("numpy>=1.0"), false);
    assert.equal(isValidPackageName("requests[security]"), false);
    assert.equal(isValidPackageName("foo bar"), false);
    assert.equal(isValidPackageName("_foo"), false);
    assert.equal(isValidPackageName("foo."), false);
  });
});

describe("uriToPackageData", () => {
  it("should return the correct package data if a correct wheel URI is given", () => {
    const testcases: [
      string,
      { name: string; version: string; fileName: string },
    ][] = [
      [
        "https://files.pythonhosted.org/packages/70/8e/0e2d847013cb52cd35b38c009bb167a1a26b2ce6cd6965bf26b47bc0bf44/requests-2.31.0-py3-none-any.whl",
        {
          name: "requests",
          version: "2.31.0",
          fileName: "requests-2.31.0-py3-none-any.whl",
        },
      ],
      [
        "https://example.com/srtrain-2.3.0-py3-none-any.whl",
        {
          name: "srtrain",
          version: "2.3.0",
          fileName: "srtrain-2.3.0-py3-none-any.whl",
        },
      ],
      [
        "https://test.net/numpy-1.25.2-cp311-cp311-emscripten_3_1_45_wasm32.whl",
        {
          name: "numpy",
          version: "1.25.2",
          fileName: "numpy-1.25.2-cp311-cp311-emscripten_3_1_45_wasm32.whl",
        },
      ],
    ];

    testcases.forEach((tc) => {
      const [url, expected] = tc;
      const pkgData = uriToPackageData(url);
      assert.equal(pkgData?.name, expected.name);
      assert.equal(pkgData?.version, expected.version);
      assert.equal(pkgData?.fileName, expected.fileName);
    });
  });

  it("should ignore query parameters and fragments in wheel URLs", () => {
    const fileName = "demo-1.0-py3-none-any.whl";
    for (const uri of [
      `https://example.com/${fileName}?v=2`,
      `https://example.com/${fileName}#fragment`,
      `HTTP://example.com:8000/wheels/${fileName}?v=2#fragment`,
    ]) {
      assert.deepEqual(uriToPackageData(uri), {
        name: "demo",
        version: "1.0",
        fileName,
      });
    }
  });

  it("should keep `?` and `#` in local paths", () => {
    const fileName = "demo-1.0-py3-none-any.whl";
    for (const uri of [
      `./cache#1/${fileName}`,
      `/tmp/cache?1/${fileName}`,
      `file:///tmp/cache#1/${fileName}`,
    ]) {
      assert.deepEqual(uriToPackageData(uri), {
        name: "demo",
        version: "1.0",
        fileName,
      });
    }
  });

  it("should return undefined if URI is not a valid wheel URI", () => {
    assert.equal(uriToPackageData("requests"), undefined);
    assert.equal(uriToPackageData("pyodide-lock"), undefined);
    assert.equal(uriToPackageData("pytest_benchmark"), undefined);
    assert.equal(
      uriToPackageData("https://demo-1.0-py3-none-any.whl"),
      undefined,
    );
    assert.equal(
      uriToPackageData(
        "https://example.com/download?name=demo-1.0-py3-none-any.whl",
      ),
      undefined,
    );
    assert.equal(
      uriToPackageData(
        "https://example.com/download#demo-1.0-py3-none-any.whl",
      ),
      undefined,
    );
  });
});
