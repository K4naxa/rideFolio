import { describe, expect, test } from "vitest";
import type { FileAsset } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildImageAsset } from "../../../../tests/helpers/utils.ts";
import FeedbackAttachments from "./FeedbackAttachments.vue";

/** A report's files: pictures as tiles, documents as named rows. */

function fileAsset(assetType: FileAsset["assetType"], originalName: string): FileAsset {
  return {
    assetType,
    originalName,
    mimeType: "application/octet-stream",
    sizeBytes: 1024,
    url: `https://example.com/${originalName}`,
  };
}

describe("FeedbackAttachments", () => {
  test("shows images as pictures, named after the uploaded file", async () => {
    const screen = renderWithApp(FeedbackAttachments, {
      props: { files: [buildImageAsset({ originalName: "crash.png" }), buildImageAsset({ originalName: "form.png" })] },
    });

    await expect.element(screen.getByRole("img", { name: "crash.png" })).toBeVisible();
    await expect.element(screen.getByRole("img", { name: "form.png" })).toBeVisible();
  });

  test("lists PDFs and other files by name", async () => {
    const screen = renderWithApp(FeedbackAttachments, {
      props: { files: [fileAsset("PDF", "receipt.pdf"), fileAsset("OTHER", "export.csv")] },
    });

    await expect.element(screen.getByRole("button", { name: "receipt.pdf" })).toBeVisible();
    await expect.element(screen.getByRole("button", { name: "export.csv" })).toBeVisible();
    await expect.element(screen.getByRole("img")).not.toBeInTheDocument();
  });
});
