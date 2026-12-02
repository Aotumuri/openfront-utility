// Responsibility: unit tests for the confirmation gate that protects unsaved work from being overwritten.
import { describe, expect, it, vi } from "vitest";
import { createOverwriteGuard } from "@/Composables/UseOverwriteGuard";

describe("OverwriteGuard", () => {
  it("runs immediately when nothing would be lost", () => {
    const guard = createOverwriteGuard(() => false);
    const proceed = vi.fn();
    guard.request(proceed);
    expect(proceed).toHaveBeenCalledOnce();
    expect(guard.pending.value).toBeNull();
  });

  it("holds the overwrite until accepted", () => {
    const guard = createOverwriteGuard(() => true);
    const proceed = vi.fn();
    guard.request(proceed);
    expect(proceed).not.toHaveBeenCalled();
    expect(guard.pending.value).not.toBeNull();
    guard.accept();
    expect(proceed).toHaveBeenCalledOnce();
    expect(guard.pending.value).toBeNull();
  });

  it("runs the cancel callback and skips the overwrite when rejected", () => {
    const guard = createOverwriteGuard(() => true);
    const proceed = vi.fn();
    const cancel = vi.fn();
    guard.request(proceed, cancel);
    guard.reject();
    expect(proceed).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledOnce();
    expect(guard.pending.value).toBeNull();
  });

  it("cancels an unanswered request when a newer one arrives", () => {
    const guard = createOverwriteGuard(() => true);
    const firstCancel = vi.fn();
    const second = vi.fn();
    guard.request(vi.fn(), firstCancel);
    guard.request(second);
    expect(firstCancel).toHaveBeenCalledOnce();
    guard.accept();
    expect(second).toHaveBeenCalledOnce();
  });
});
