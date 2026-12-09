import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { ImageAsset, Vehicle, VehicleCategory } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAccessibleVehicle } from "@/test/refill-factories.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import VehicleFormView from "@/features/vehicles/views/VehicleFormView.vue";

// Desktop, so the photo menu renders as a dropdown rather than useIsMobile's drawer.
beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => vi.restoreAllMocks());

const VEHICLE_TYPES: VehicleCategory[] = ["car", "motorcycle", "boat", "other"].map((code) => ({
  code,
  nameKey: `vehicle.types.${code}`,
  icon: null,
}));

const variant = (width: number) => ({
  url: "https://example.test/golf.jpg",
  sizeBytes: 1_000,
  width,
  height: width / 2,
});
const PHOTO: ImageAsset = {
  assetType: "IMAGE",
  originalName: "golf.jpg",
  blurHash: "LEHV6nWB2yk8pyo0adR*.7kCMdnj",
  processingStatus: "READY",
  width: 3000,
  height: 1500,
  thumbnail: variant(200),
  medium: variant(800),
  large: variant(1600),
  original: variant(3000),
};

function buildVehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    ...buildAccessibleVehicle({ name: "Blue Golf" }),
    type: VEHICLE_TYPES[0],
    fuelType: "DIESEL",
    ...overrides,
  } as Vehicle;
}

/** Seeds the caches the real queries read from; nothing is mocked but the HTTP calls. */
function renderForm(vehicle?: Vehicle) {
  const screen = renderWithApp(VehicleFormView, { props: vehicle ? { id: vehicle.id } : {} });
  screen.queryClient.setQueryData(queryKeys.vehicles.all, vehicle ? [vehicle] : []);
  screen.queryClient.setQueryData(queryKeys.vehicles.types, VEHICLE_TYPES);
  if (vehicle) screen.queryClient.setQueryData(queryKeys.vehicles.byId(vehicle.id), vehicle);
  return screen;
}

const imageFile = (name = "golf.png") => new File([new Uint8Array([137, 80, 78, 71])], name, { type: "image/png" });

describe("VehicleFormView", () => {
  describe("creating", () => {
    test("offers a tile per vehicle type with none picked", async () => {
      const screen = renderForm();

      const radios = screen.getByRole("radio");
      await expect.element(radios.nth(3)).toBeVisible();
      expect(radios.elements()).toHaveLength(4);
      for (const radio of radios.elements()) expect(radio).toHaveAttribute("aria-checked", "false");
    });

    test("asks for a name and a type before submitting", async () => {
      const postForm = vi.spyOn(api, "postForm");
      const screen = renderForm();

      await screen.getByRole("button", { name: "Create vehicle" }).click();

      await expect.element(screen.getByText("Vehicle name is required")).toBeVisible();
      await expect.element(screen.getByText("Vehicle type is required")).toBeVisible();
      expect(postForm).not.toHaveBeenCalled();
    });

    test("posts the picked type, unit and fuel, then opens the new vehicle", async () => {
      const postForm = vi.spyOn(api, "postForm").mockResolvedValue({ data: { newVehicleId: "new-vehicle" } });
      const screen = renderForm();
      const replace = vi.spyOn(screen.router, "replace");

      await screen.getByRole("radio", { name: "Motorcycle" }).click();
      await screen.getByRole("textbox", { name: /^Name/ }).fill("Weekend bike");
      await screen.getByRole("tab", { name: "Miles" }).click();
      await screen.getByRole("textbox", { name: "Current odometer" }).fill("20000");
      await screen.getByRole("tab", { name: "Diesel" }).click();
      await screen.getByRole("textbox", { name: "VIN" }).fill("jkavn2c1xca049464");
      await screen.getByRole("button", { name: "Create vehicle" }).click();

      await vi.waitFor(() =>
        expect(postForm).toHaveBeenCalledWith(
          "/vehicles",
          expect.objectContaining({
            name: "Weekend bike",
            type: "motorcycle",
            odometerType: "MILE",
            odometer: 20_000,
            fuelType: "DIESEL",
            vin: "JKAVN2C1XCA049464",
          }),
        ),
      );
      await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/vehicles/new-vehicle"));
    });

    test("uppercases the VIN and counts it against 17 characters", async () => {
      const screen = renderForm();

      const vin = screen.getByRole("textbox", { name: "VIN" });
      await vin.fill("jkavn");

      await expect.element(vin).toHaveValue("JKAVN");
      await expect.element(screen.getByText("5 / 17")).toBeVisible();
    });
  });

  describe("photo", () => {
    test("turns a picked photo into a preview that can be dropped again", async () => {
      const screen = renderForm();

      await screen.getByTestId("vehicle-photo-input").upload(imageFile());
      await screen.getByRole("button", { name: "Edit photo" }).click();
      await screen.getByRole("menuitem", { name: "Remove photo" }).click();

      await expect.element(screen.getByRole("button", { name: /Add a photo/ })).toBeVisible();
      // Nothing was saved yet, so there is nothing to remove on the server either.
      await expect.element(screen.getByText("Photo will be removed when you save.")).not.toBeInTheDocument();
    });

    test("refuses a file that is not an image", async () => {
      const screen = renderForm();

      await screen.getByTestId("vehicle-photo-input").upload(new File(["hello"], "notes.txt", { type: "text/plain" }));

      await expect.element(screen.getByRole("alert")).toHaveTextContent("Must be JPEG, PNG, or WebP");
      await expect.element(screen.getByRole("button", { name: /Add a photo/ })).toBeVisible();
    });
  });

  describe("editing", () => {
    test("prefills the vehicle and keeps type, unit and odometer read-only", async () => {
      const screen = renderForm(buildVehicle());

      await expect.element(screen.getByRole("textbox", { name: /^Name/ })).toHaveValue("Blue Golf");
      await expect.element(screen.getByTestId("vehicle-type-locked")).toHaveTextContent("Car");
      await expect.element(screen.getByRole("radiogroup")).not.toBeInTheDocument();
      await expect.element(screen.getByRole("tab", { name: "Kilometers" })).toBeDisabled();
      await expect.element(screen.getByRole("textbox", { name: "Odometer" })).toBeDisabled();
      await expect.element(screen.getByRole("tab", { name: "Diesel" })).toHaveAttribute("aria-selected", "true");
    });

    test("removes the saved photo only when the form is saved", async () => {
      const vehicle = buildVehicle({ image: PHOTO });
      const putForm = vi.spyOn(api, "putForm").mockResolvedValue({ data: undefined });
      const screen = renderForm(vehicle);

      await screen.getByRole("button", { name: "Edit photo" }).click();
      await screen.getByRole("menuitem", { name: "Remove photo" }).click();

      await expect.element(screen.getByText("Photo will be removed when you save.")).toBeVisible();
      expect(putForm).not.toHaveBeenCalled();

      await screen.getByRole("button", { name: "Save changes" }).click();

      await vi.waitFor(() =>
        expect(putForm).toHaveBeenCalledWith(
          `/vehicles/${vehicle.id}`,
          expect.objectContaining({ name: "Blue Golf", removeImage: true }),
        ),
      );
    });

    test("keeps the photo when the removal is undone", async () => {
      const vehicle = buildVehicle({ image: PHOTO });
      const putForm = vi.spyOn(api, "putForm").mockResolvedValue({ data: undefined });
      const screen = renderForm(vehicle);

      await screen.getByRole("button", { name: "Edit photo" }).click();
      await screen.getByRole("menuitem", { name: "Remove photo" }).click();
      await screen.getByRole("button", { name: "Undo" }).click();

      await expect.element(screen.getByRole("button", { name: "Edit photo" })).toBeVisible();

      await screen.getByRole("button", { name: "Save changes" }).click();

      await vi.waitFor(() => expect(putForm).toHaveBeenCalled());
      expect(putForm.mock.calls[0]?.[1]).not.toHaveProperty("removeImage");
    });

    test("puts a server error on the field it names", async () => {
      vi.spyOn(api, "putForm").mockRejectedValue({
        response: { data: { field: "licensePlate", message: "This plate is on another vehicle" } },
      });
      const screen = renderForm(buildVehicle());

      await screen.getByRole("button", { name: "Save changes" }).click();

      await expect.element(screen.getByText("This plate is on another vehicle")).toBeVisible();
    });

    test("puts a server error about the photo on the photo field", async () => {
      vi.spyOn(api, "putForm").mockRejectedValue({
        response: {
          data: { field: "image", message: '"huge.jpg" is too large. Images can be at most 50 megapixels.' },
        },
      });
      const screen = renderForm(buildVehicle());

      await screen.getByTestId("vehicle-photo-input").upload(imageFile());
      await screen.getByRole("button", { name: "Save changes" }).click();

      await expect.element(screen.getByText(/at most 50 megapixels/)).toBeVisible();
    });
  });
});
