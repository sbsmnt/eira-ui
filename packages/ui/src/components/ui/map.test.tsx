import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fitPlaces,
  groupPins,
  type MapPin,
  MapView,
  type MapViewProps,
  shapesFromGeoJSON,
} from "@/components/ui/map";

const pins: MapPin[] = [
  { id: "porto", lat: 41.15, lng: -8.61, label: "Porto", content: "Open until 6" },
  { id: "faro", lat: 37.02, lng: -7.93, label: "Faro" },
];
const position = { lat: 39, lng: -8, zoom: 6 };

const show = (props: Partial<MapViewProps> = {}) =>
  render(
    <MotionConfig reducedMotion="always">
      <MapView label="Our shops" pins={pins} position={position} {...props} />
    </MotionConfig>,
  );

describe("fitPlaces", () => {
  const size = { width: 600, height: 400 };

  it("puts the places in the middle, closer when they're closer together", () => {
    const far = fitPlaces(
      [
        { lat: 0, lng: -20 },
        { lat: 0, lng: 40 },
      ],
      size,
    );
    const near = fitPlaces(
      [
        { lat: 0, lng: 9 },
        { lat: 0, lng: 11 },
      ],
      size,
    );
    expect(far.lng).toBeCloseTo(10);
    expect(far.lat).toBeCloseTo(0);
    expect(near.zoom).toBeGreaterThan(far.zoom);
  });

  it("copes with one place and with none", () => {
    expect(fitPlaces([{ lat: 41, lng: -8 }], size)).toMatchObject({ zoom: 15 });
    expect(fitPlaces([], size).zoom).toBe(1);
  });
});

describe("groupPins", () => {
  it("gathers pins from afar and parts them up close", () => {
    expect(groupPins(pins, 2)).toHaveLength(1);
    expect(groupPins(pins, 2)[0]?.pins).toHaveLength(2);
    expect(groupPins(pins, 10)).toHaveLength(2);
  });
});

describe("shapesFromGeoJSON", () => {
  it("reads areas and lines, leaves points out and lets you style them", () => {
    const ring = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ];
    const shapes = shapesFromGeoJSON(
      {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            id: "a",
            properties: { name: "Here" },
            geometry: { type: "MultiPolygon", coordinates: [[ring], [ring]] },
          },
          {
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: [
                [-8, 41],
                [-9, 38],
              ],
            },
          },
          { type: "Feature", geometry: { type: "Point", coordinates: [0, 0] } },
          { type: "Feature", geometry: null },
        ],
      },
      ({ name }) => (name ? { label: String(name) } : {}),
    );
    expect(shapes).toHaveLength(2);
    expect(shapes[0]).toMatchObject({ type: "area", label: "Here" });
    expect(shapes[0]?.points).toHaveLength(2);
    expect(shapes[1]).toMatchObject({
      type: "line",
      points: [
        [
          { lat: 41, lng: -8 },
          { lat: 38, lng: -9 },
        ],
      ],
    });
  });
});

describe("MapView", () => {
  // jsdom only captures real pointers.
  beforeEach(() => {
    vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens a pin's card, and Escape closes it and goes back to the pin", async () => {
    const onSelectedChange = vi.fn();
    show({ onSelectedChange });
    const pin = screen.getByRole("button", { name: "Porto" });
    await userEvent.click(pin);
    expect(screen.getByRole("group", { name: "Porto" })).toHaveTextContent("Open until 6");
    expect(onSelectedChange).toHaveBeenLastCalledWith("porto");
    await userEvent.keyboard("{Escape}");
    expect(onSelectedChange).toHaveBeenLastCalledWith(null);
    expect(pin).toHaveFocus();
    expect(pin).toHaveAttribute("aria-expanded", "false");
  });

  it("moves and zooms with the keyboard, within its limits", async () => {
    const onPositionChange = vi.fn();
    show({ onPositionChange, maxZoom: 7 });
    screen.getByRole("application").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onPositionChange.mock.lastCall?.[0].lng).toBeGreaterThan(-8);
    await userEvent.keyboard("+++");
    expect(onPositionChange.mock.lastCall?.[0].zoom).toBe(7);
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeDisabled();
  });

  it("goes to a new position", () => {
    const onPositionChange = vi.fn();
    const view = (lat: number) => (
      <MotionConfig reducedMotion="always">
        <MapView label="Map" position={{ ...position, lat }} onPositionChange={onPositionChange} />
      </MotionConfig>
    );
    const { rerender } = render(view(39));
    expect(onPositionChange).not.toHaveBeenCalled();
    rerender(view(41));
    expect(onPositionChange).toHaveBeenLastCalledWith({ ...position, lat: 41 });
  });

  it("says where it was pressed", () => {
    const onPress = vi.fn();
    show({ onPress });
    fireEvent.click(screen.getByRole("application"), { clientX: 0, clientY: 0 });
    const place = onPress.mock.lastCall?.[0];
    expect(place.lat).toBeCloseTo(39);
    expect(place.lng).toBeCloseTo(-8);
  });

  it("moves with a drag, which isn't a press", () => {
    const onPositionChange = vi.fn();
    const onPress = vi.fn();
    show({ onPositionChange, onPress });
    const map = screen.getByRole("application");
    fireEvent.pointerDown(map, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(map, { clientX: 50, clientY: 100 });
    fireEvent.pointerUp(map);
    fireEvent.click(map);
    expect(onPositionChange.mock.lastCall?.[0].lng).toBeGreaterThan(-8);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("leaves the wheel to the page unless a key is held", () => {
    const onPositionChange = vi.fn();
    show({ onPositionChange });
    const map = screen.getByRole("application");
    expect(fireEvent.wheel(map, { deltaY: -100 })).toBe(true);
    expect(onPositionChange).not.toHaveBeenCalled();
    expect(fireEvent.wheel(map, { deltaY: -100, ctrlKey: true })).toBe(false);
    expect(onPositionChange.mock.lastCall?.[0].zoom).toBeGreaterThan(6);
  });

  it("gathers pins into one that zooms in", async () => {
    const onPositionChange = vi.fn();
    show({ position: { ...position, zoom: 2 }, onPositionChange });
    await userEvent.click(screen.getByRole("button", { name: /^2 places: Porto, Faro/ }));
    expect(onPositionChange.mock.lastCall?.[0].zoom).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole("button", { name: "Faro" })).toBeInTheDocument();
  });
});
