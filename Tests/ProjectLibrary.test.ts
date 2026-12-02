// Responsibility: unit tests for project / version creation, editing and validation.
import { describe, expect, it } from "vitest";
import { Grid } from "@/Core/Grid";
import { encodePattern } from "@/Core/PatternCodec";
import { addVersion, createProject, createVersion, deleteVersion, getLatestVersion, isProject, isSnapshotSaved, mergeProjects, parseProjects, renameProject, renameVersion, serializeProjects } from "@/Core/ProjectLibrary";

const code = encodePattern(new Grid(8, 8), 0);
const v1 = createVersion("v1", "first", code, "#ffffff", "#000000", 100);
const v2 = createVersion("v2", "second", code, "#ff0000", "#00ff00", 200);

describe("ProjectLibrary", () => {
  it("creates a project and appends versions", () => {
    const project = addVersion(createProject("p", "Skin", v1), v2);
    expect(project.versions.map((v) => v.id)).toEqual(["v1", "v2"]);
    expect(project.updatedAt).toBe(200);
    expect(getLatestVersion(project).id).toBe("v2");
  });

  it("never deletes the last remaining version", () => {
    const project = addVersion(createProject("p", "Skin", v1), v2);
    const one = deleteVersion(project, "v1");
    expect(one.versions.map((v) => v.id)).toEqual(["v2"]);
    expect(deleteVersion(one, "v2").versions).toHaveLength(1);
  });

  it("renames projects and versions, ignoring blank names", () => {
    const project = createProject("p", "Skin", v1);
    expect(renameProject(project, "  New ").name).toBe("New");
    expect(renameProject(project, "  ").name).toBe("Skin");
    expect(renameVersion(project, "v1", "Better").versions[0].name).toBe("Better");
    expect(renameVersion(project, "v1", "").versions[0].name).toBe("first");
  });

  it("round-trips through JSON and rejects malformed data", () => {
    const project = addVersion(createProject("p", "Skin", v1), v2);
    expect(parseProjects(serializeProjects([project]))).toEqual([project]);
    expect(parseProjects("not json")).toEqual([]);
    expect(parseProjects(null)).toEqual([]);
    const badCode = { ...project, versions: [{ ...v1, code: "###" }] };
    const badColor = { ...project, versions: [{ ...v1, primary: "red" }] };
    const empty = { ...project, versions: [] };
    expect(isProject(badCode)).toBe(false);
    expect(isProject(badColor)).toBe(false);
    expect(isProject(empty)).toBe(false);
    expect(parseProjects(JSON.stringify([project, badCode, { bad: true }]))).toHaveLength(1);
  });

  it("merges imports without duplicating ids", () => {
    const a = createProject("a", "A", v1);
    const b = createProject("b", "B", v2);
    const merged = mergeProjects([a], [a, b]);
    expect(merged.added).toBe(1);
    expect(merged.projects.map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("detects whether a code and colour pair is stored in any version", () => {
    const projects = [addVersion(createProject("p", "Skin", v1), v2)];
    expect(isSnapshotSaved(projects, code, "#ff0000", "#00ff00")).toBe(true);
    expect(isSnapshotSaved(projects, code, "#ff0000", "#000000")).toBe(false);
    expect(isSnapshotSaved([], code, "#ffffff", "#000000")).toBe(false);
  });
});
