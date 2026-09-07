import type { FuelType, OdometerType } from "prisma/generated/client";

/**
 * A blueprint for one generated vehicle. Fuel maths is expressed per odometer
 * unit so the same model works for distance-based (km/mi) and hour-based
 * (boat, tractor, mower) vehicles without special cases downstream.
 */
export type VehiclePreset = {
  /** Vehicle type `code` this preset belongs to (see seeds/vehicle-types). */
  typeCode: string;
  make: string;
  model: string;
  yearRange: [number, number];
  fuelType: FuelType;
  odometerType: OdometerType;
  /** Odometer reading the vehicle starts the generated history at. */
  startOdometerRange: [number, number];
  /** Odometer units accumulated per year of history. */
  unitsPerYearRange: [number, number];
  /** Litres burned per odometer unit (per km, per mile or per hour). */
  litersPerUnit: number;
  tankLiters: number;
  /** Days between refills. Hour-based vehicles get used far less often. */
  refillIntervalDays: [number, number];
};

export const VEHICLE_PRESETS: readonly VehiclePreset[] = [
  {
    typeCode: "car",
    make: "Volvo",
    model: "V60 D4",
    yearRange: [2014, 2020],
    fuelType: "DIESEL",
    odometerType: "KILOMETER",
    startOdometerRange: [68000, 190000],
    unitsPerYearRange: [14000, 26000],
    litersPerUnit: 0.058,
    tankLiters: 60,
    refillIntervalDays: [9, 17],
  },
  {
    typeCode: "car",
    make: "Toyota",
    model: "Corolla Hybrid",
    yearRange: [2019, 2024],
    fuelType: "HYBRID",
    odometerType: "KILOMETER",
    startOdometerRange: [8000, 70000],
    unitsPerYearRange: [11000, 21000],
    litersPerUnit: 0.045,
    tankLiters: 43,
    refillIntervalDays: [12, 22],
  },
  {
    typeCode: "car",
    make: "Volkswagen",
    model: "Golf 1.4 TSI",
    yearRange: [2013, 2021],
    fuelType: "GASOLINE",
    odometerType: "KILOMETER",
    startOdometerRange: [42000, 165000],
    unitsPerYearRange: [9000, 19000],
    litersPerUnit: 0.068,
    tankLiters: 50,
    refillIntervalDays: [10, 19],
  },
  {
    typeCode: "car",
    make: "Škoda",
    model: "Octavia Combi",
    yearRange: [2015, 2022],
    fuelType: "DIESEL",
    odometerType: "KILOMETER",
    startOdometerRange: [55000, 175000],
    unitsPerYearRange: [15000, 30000],
    litersPerUnit: 0.055,
    tankLiters: 55,
    refillIntervalDays: [8, 15],
  },
  {
    typeCode: "motorcycle",
    make: "Yamaha",
    model: "MT-07",
    yearRange: [2016, 2023],
    fuelType: "GASOLINE",
    odometerType: "KILOMETER",
    startOdometerRange: [4000, 38000],
    unitsPerYearRange: [3500, 9000],
    litersPerUnit: 0.044,
    tankLiters: 14,
    refillIntervalDays: [11, 26],
  },
  {
    typeCode: "motorcycle",
    make: "Honda",
    model: "CB500F",
    yearRange: [2015, 2022],
    fuelType: "GASOLINE",
    odometerType: "KILOMETER",
    startOdometerRange: [2500, 30000],
    unitsPerYearRange: [3000, 8000],
    litersPerUnit: 0.038,
    tankLiters: 17,
    refillIntervalDays: [12, 28],
  },
  {
    typeCode: "boat",
    make: "Yamarin",
    model: "63 Bow Rider",
    yearRange: [2012, 2022],
    fuelType: "GASOLINE",
    odometerType: "HOUR",
    startOdometerRange: [80, 620],
    unitsPerYearRange: [45, 110],
    litersPerUnit: 14.5,
    tankLiters: 130,
    refillIntervalDays: [16, 34],
  },
  {
    typeCode: "other",
    make: "Valtra",
    model: "A75",
    yearRange: [2008, 2019],
    fuelType: "DIESEL",
    odometerType: "HOUR",
    startOdometerRange: [900, 4200],
    unitsPerYearRange: [180, 420],
    litersPerUnit: 8.5,
    tankLiters: 110,
    refillIntervalDays: [14, 30],
  },
  {
    typeCode: "other",
    make: "Husqvarna",
    model: "TS 242TXD",
    yearRange: [2017, 2024],
    fuelType: "GASOLINE",
    odometerType: "HOUR",
    startOdometerRange: [20, 260],
    unitsPerYearRange: [30, 70],
    litersPerUnit: 2.4,
    tankLiters: 13,
    refillIntervalDays: [18, 40],
  },
];

/** Base pump price per litre, before seasonal drift and noise. */
export const FUEL_BASE_PRICE: Record<FuelType, number> = {
  GASOLINE: 1.79,
  DIESEL: 1.72,
  HYBRID: 1.79,
};

export const SERVICE_PROVIDERS: readonly string[] = [
  "Home garage",
  "Autopalvelu Mäkinen",
  "Rengasmestarit",
  "Motorpoint Service",
  "Veljekset Laine Oy",
  "Kaupungin Autohuolto",
  "Marine Service Center",
];

/** Fallback for parts whose category has no dedicated title pool. */
export const GENERIC_TITLES: readonly string[] = [
  "General service",
  "Annual inspection prep",
];

/**
 * Maintenance titles keyed by the maintenance category `code` of the primary
 * part being replaced, so the title always matches what was actually logged.
 */
export const MAINTENANCE_TITLES: Record<string, readonly string[]> = {
  engine: ["Engine service", "Spark plug replacement", "Timing belt service"],
  transmission_and_drivetrain: ["Clutch inspection", "Gearbox oil change"],
  cooling_systems: ["Coolant flush", "Thermostat replacement"],
  fuel_systems: ["Fuel filter change", "Injector cleaning"],
  exhaust_and_emissions: ["Exhaust repair", "Lambda sensor replacement"],
  brakes: ["Brake service", "Brake pad replacement", "Brake fluid change"],
  suspension_and_steering: ["Suspension overhaul", "Wheel alignment"],
  tires_and_wheels: ["Seasonal tire change", "New tires fitted"],
  electrical_electronics: ["Battery replacement", "Electrical fault repair"],
  hvac: ["A/C service", "Cabin filter replacement"],
  fluids_and_filters: ["Oil and filter change", "Annual fluids service"],
  body_exterior: ["Rust treatment", "Windscreen wiper replacement"],
  interior: ["Interior trim repair"],
  other: GENERIC_TITLES,
};

export const MAINTENANCE_NOTES: readonly string[] = [
  "Everything looked good otherwise.",
  "Mechanic mentioned the rear bushings should be checked next year.",
  "Parts ordered online, fitted at home over the weekend.",
  "Took longer than expected, the bolts were seized.",
  "Kept the old parts in the garage as spares.",
  "Price included labour and disposal fee.",
  "",
];

export const NOTE_TEMPLATES: readonly { title: string; content: string }[] = [
  {
    title: "Tire sizes",
    content:
      "Summer 225/45R17, winter 205/55R16 on steel rims. Winter set stored in the garage loft.",
  },
  {
    title: "Oil specification",
    content: "Takes 5W-30 full synthetic, roughly 4.5 litres with the filter.",
  },
  {
    title: "Key codes",
    content:
      "Spare key is in the kitchen drawer. Wheel lock key lives in the glovebox.",
  },
  {
    title: "Insurance renewal",
    content:
      "Policy renews every spring. Worth comparing quotes before it auto-renews.",
  },
  {
    title: "Strange noise",
    content:
      "Light rattle from the front end over speed bumps. Only when cold, disappears after a few minutes.",
  },
  {
    title: "Battery",
    content:
      "Battery fitted a couple of years ago, 70Ah. Struggles a bit in hard frost.",
  },
  {
    title: "Fuel notes",
    content:
      "Runs noticeably better on 98 octane. Cheapest station is the one by the motorway junction.",
  },
  {
    title: "Service history",
    content:
      "Full history in the folder in the boot. Previous owner did everything at the dealer.",
  },
  {
    title: "Winter storage",
    content:
      "Battery on a maintainer, tank filled, stored under a breathable cover.",
  },
  {
    title: "Warranty",
    content: "Extended warranty covers the drivetrain for another two years.",
  },
];

export const TODO_TEMPLATES: readonly { title: string; description: string }[] =
  [
    {
      title: "Book annual inspection",
      description: "Inspection window opens next month, book early for a slot.",
    },
    {
      title: "Swap to winter tires",
      description: "Before the first frost. Check tread depth while swapping.",
    },
    {
      title: "Replace wiper blades",
      description: "Streaking badly on the driver's side.",
    },
    {
      title: "Top up washer fluid",
      description: "Buy the -20C mixture, the summer one is nearly empty.",
    },
    {
      title: "Check tire pressures",
      description: "All four plus the spare.",
    },
    {
      title: "Fix rattling trim",
      description: "Passenger side door card, probably a loose clip.",
    },
    {
      title: "Order new air filter",
      description:
        "Original one is looking grey, order before next oil change.",
    },
    {
      title: "Wash and wax",
      description: "Especially the underbody after the salt season.",
    },
    {
      title: "Renew road tax",
      description: "Payment reference is in the glovebox folder.",
    },
    {
      title: "Investigate warning light",
      description: "Comes on intermittently. Read the codes with the OBD tool.",
    },
  ];

export const REFILL_NOTES: readonly string[] = [
  "Filled up before a longer trip.",
  "Station by the motorway, price was decent.",
  "Splash and dash, was running low.",
  "Cheapest price this month.",
  "Added injector cleaner too.",
];
