import type { Reactive } from "vue";
import type { RefillFormValues } from "@repo/validation";

type CostFields = Pick<RefillFormValues, "fuelAmount" | "pricePerUnit" | "costTotal">;

export const useRefillCostCalculations = (formState: Reactive<CostFields>) => {
  function handleFuelAmountChange(value: number) {
    const fuelAmount = value;
    formState.fuelAmount = fuelAmount;
    const pricePerUnit = Number(formState.pricePerUnit);
    if (!isNaN(fuelAmount) && pricePerUnit) {
      formState.costTotal = parseFloat((fuelAmount * pricePerUnit).toFixed(2));
    }
  }

  function handlePricePerUnitChange(value: number) {
    const pricePerUnit = value;
    formState.pricePerUnit = isNaN(pricePerUnit) ? undefined : pricePerUnit;
    const fuelAmount = Number(formState.fuelAmount);
    if (!isNaN(pricePerUnit) && fuelAmount) {
      formState.costTotal = parseFloat((fuelAmount * pricePerUnit).toFixed(2));
    }
  }

  function handleCostTotalChange(value: number) {
    const totalCost = value;
    formState.costTotal = isNaN(totalCost) ? undefined : totalCost;
    const fuelAmount = Number(formState.fuelAmount);
    if (!isNaN(totalCost) && fuelAmount && fuelAmount > 0) {
      formState.pricePerUnit = parseFloat((totalCost / fuelAmount).toFixed(3));
    }
  }

  return {
    handleFuelAmountChange,
    handlePricePerUnitChange,
    handleCostTotalChange,
  };
};
