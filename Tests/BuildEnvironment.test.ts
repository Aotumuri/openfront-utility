// Responsibility: environment classification — dev server, local build and the deployed site.
import { describe, expect, it } from "vitest";
import { classifyEnvironment, titlePrefix } from "@/Core/BuildEnvironment";

const facts = (hostname: string, isDev = false, protocol = "https:") => ({ isDev, hostname, protocol });

describe("classifyEnvironment", () => {
  it("treats any dev-server build as dev", () => {
    expect(classifyEnvironment(facts("localhost", true, "http:"))).toBe("dev");
    expect(classifyEnvironment(facts("example.github.io", true))).toBe("dev");
  });

  it("treats a production build on this machine or LAN as local", () => {
    expect(classifyEnvironment(facts("localhost", false, "http:"))).toBe("local");
    expect(classifyEnvironment(facts("127.0.0.1", false, "http:"))).toBe("local");
    expect(classifyEnvironment(facts("192.168.0.5", false, "http:"))).toBe("local");
    expect(classifyEnvironment(facts("", false, "file:"))).toBe("local");
  });

  it("treats a public host as online", () => {
    expect(classifyEnvironment(facts("aotumuri.github.io"))).toBe("online");
    expect(classifyEnvironment(facts("172.32.0.1"))).toBe("online");
  });

  it("prefixes the title only for non-online copies", () => {
    expect(titlePrefix("dev")).toBe("[DEV] ");
    expect(titlePrefix("local")).toBe("[LOCAL] ");
    expect(titlePrefix("online")).toBe("");
  });
});
