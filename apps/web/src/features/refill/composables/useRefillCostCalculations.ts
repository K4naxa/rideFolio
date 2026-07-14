import type { Reactive } from "vue";
import type { RefillFormValues } from "@repo/validation";

type CostFields = Pick<RefillFormValues, "fuelAmount" | "pricePerUnit" | "costTotal">;

export const useRefillCostCalculations = (formState: Reactive<CostFields>) => {
  function handleFuelAmountChange(v: string) {
    const fuelAmount = Number(v.replace(",", ".").replace(/[^\d.-]/g, ""));
    formState.fuelAmount = fuelAmount;
    const pricePerUnit = Number(formState.pricePerUnit);
    if (!isNaN(fuelAmount) && pricePerUnit) {
      formState.costTotal = parseFloat((fuelAmount * pricePerUnit).toFixed(2));
    }
  }

  function handlePricePerUnitChange(v: string) {
    const pricePerUnit = Number(v.replace(",", ".").replace(/[^\d.-]/g, ""));
    formState.pricePerUnit = isNaN(pricePerUnit) ? undefined : pricePerUnit;
    const fuelAmount = Number(formState.fuelAmount);
    if (!isNaN(pricePerUnit) && fuelAmount) {
      formState.costTotal = parseFloat((fuelAmount * pricePerUnit).toFixed(2));
    }
  }

  function handleCostTotalChange(v: string) {
    const totalCost = Number(v.replace(",", ".").replace(/[^\d.-]/g, ""));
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
