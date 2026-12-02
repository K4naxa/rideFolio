import type { ImageAsset, Measurement } from "@repo/validation";

export function buildImageAsset(values?: Partial<ImageAsset>): ImageAsset {
  return {
    assetType: "IMAGE",
    originalName: values?.originalName ?? "test-image.jpg",
    blurHash: values?.blurHash ?? "L4K6IU~q0L~q00M{M{~q",
    processingStatus: values?.processingStatus ?? "READY",
    width: values?.width ?? 3840,
    height: values?.height ?? 2880,
    thumbnail: values?.thumbnail ?? {
      url: "https://example.com/thumb.jpg",
      sizeBytes: 5000,
      width: 150,
      height: 150,
    },
    medium: values?.medium ?? {
      url: "https://example.com/medium.jpg",
      sizeBytes: 50000,
      width: 800,
      height: 600,
    },
    large: values?.large ?? {
      url: "https://example.com/large.jpg",
      sizeBytes: 200000,
      width: 1920,
      height: 1440,
    },
    original: values?.original ?? {
      url: "https://example.com/original.jpg",
      sizeBytes: 500000,
      width: 3840,
      height: 2880,
    },
  };
}

export function buildConversionResult(values?: Partial<Measurement>): Measurement {
  return {
    value: values?.value ?? 100,
    unit: values?.unit ?? "L",
    type: values?.type ?? "FUEL",
  };
}
