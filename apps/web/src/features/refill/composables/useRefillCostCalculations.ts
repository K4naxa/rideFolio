import type { Reactive } from "vue";
import type { RefillFormValues } from "@repo/validation";

type CostFields = Pick<Partial<RefillFormValues>, "fuelAmount" | "pricePerUnit" | "costTotal">;

const roundTo = (value: number, decimals: number) => Number(value.toFixed(decimals));

/**
 * Keeps the three cost fields in agreement: amount x unit price = total.
 * Text parsing belongs to the input, so these handlers deal in numbers only —
 * `undefined` means the field is empty and nothing can be derived from it.
 */
export const useRefillCostCalculations = (formState: Reactive<CostFields>) => {
  function handleFuelAmountChange(fuelAmount: number | undefined) {
    formState.fuelAmount = fuelAmount;
    const { pricePerUnit } = formState;
    if (fuelAmount !== undefined && pricePerUnit !== undefined) {
      formState.costTotal = roundTo(fuelAmount * pricePerUnit, 2);
    }
  }

  function handlePricePerUnitChange(pricePerUnit: number | undefined) {
    formState.pricePerUnit = pricePerUnit;
    const { fuelAmount } = formState;
    if (pricePerUnit !== undefined && fuelAmount !== undefined) {
      formState.costTotal = roundTo(fuelAmount * pricePerUnit, 2);
    }
  }

  function handleCostTotalChange(costTotal: number | undefined) {
    formState.costTotal = costTotal;
    const { fuelAmount } = formState;
    if (costTotal !== undefined && fuelAmount) {
      formState.pricePerUnit = roundTo(costTotal / fuelAmount, 3);
    }
  }

  return {
    handleFuelAmountChange,
    handlePricePerUnitChange,
    handleCostTotalChange,
  };
};
