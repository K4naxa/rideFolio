/**
 * Desktop column layout for the to-do list, shared by the open row, the completed row
 * and the list's header row so the three line up. Below `lg` a row is a plain flex line
 * with its meta stacked under the title, and none of these classes apply.
 *
 * The rows render each value once. At `lg` the wrappers around the title and the meta
 * switch to `display: contents`, so the title, vehicle and deadlines become direct grid
 * items and are placed by the column classes below. Rendering them twice (a mobile copy
 * and a desktop copy) would double every label for screen readers and tests.
 *
 * Columns: checkbox · title · [vehicle] · due date · due odometer · actions.
 */
export type TodoColumn = "title" | "vehicle" | "date" | "odometer" | "actions";

const GRID = {
  withVehicle: "lg:grid lg:grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,12rem)_8.5rem_8.5rem_4.5rem] lg:gap-x-4",
  withoutVehicle: "lg:grid lg:grid-cols-[1.25rem_minmax(0,1fr)_8.5rem_8.5rem_4.5rem] lg:gap-x-4",
};

const COLUMNS: Record<"withVehicle" | "withoutVehicle", Record<TodoColumn, string>> = {
  withVehicle: {
    title: "lg:col-start-2 lg:row-start-1",
    vehicle: "lg:col-start-3 lg:row-start-1",
    date: "lg:col-start-4 lg:row-start-1",
    odometer: "lg:col-start-5 lg:row-start-1",
    actions: "lg:col-start-6 lg:row-start-1",
  },
  withoutVehicle: {
    title: "lg:col-start-2 lg:row-start-1",
    vehicle: "",
    date: "lg:col-start-3 lg:row-start-1",
    odometer: "lg:col-start-4 lg:row-start-1",
    actions: "lg:col-start-5 lg:row-start-1",
  },
};

const key = (showVehicle: boolean) => (showVehicle ? "withVehicle" : "withoutVehicle");

export function todoRowGrid(showVehicle: boolean): string {
  return GRID[key(showVehicle)];
}

export function todoColumn(column: TodoColumn, showVehicle: boolean): string {
  return COLUMNS[key(showVehicle)][column];
}
