<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";

import StepPreferences from "./components/StepPreferences.vue";
import StepVehicleBasics from "./components/StepVehicleBasics.vue";
import StepVehicleDetails from "./components/StepVehicleDetails.vue";

import { useAuth } from "@/lib/authClient.ts";
import { useEntitlements } from "@/lib/composables/useEntitlements";
import { useUser } from "@/lib/queries/user/user-queries";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useVehicleCreate } from "@/lib/queries/vehicles/vehicle-mutations";

import { vehicleCreateSchema, type VehicleCreateInput } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";
import type { AxiosError } from "axios";
import { applyServerError } from "@/lib/api.ts";
import FormError from "@/components/forms/FormError.vue";

const TOTAL_STEPS = 3;
const STEP_LABELS: Record<number, string> = {
  1: "Preferences",
  2: "Your first ride",
  3: "A few details",
};

const toast = useToast();
const router = useRouter();
const auth = useAuth();
const isMobile = useIsMobile();
const { isLoading: isLoadingUser } = useUser();
const { canCreateVehicle, entitlements } = useEntitlements();
const { mutateAsync: createVehicleAsync } = useVehicleCreate();

const step = ref<1 | 2 | 3>(1);
const direction = ref<1 | -1>(1);
const stepContainerRef = ref<HTMLElement | null>(null);

const progressPercent = computed(() => (step.value / TOTAL_STEPS) * 100);

const form = useTemplateRef("form");
const formError = ref<string | null>(null);
const formState = reactive<Partial<VehicleCreateInput>>({
  name: "",
  model: "",
  make: "",
  type: undefined,
  year: undefined,
  licensePlate: undefined,
  odometer: undefined,
  image: undefined,
  odometerType: "KILOMETER",
  fuelType: "GASOLINE",
});

const canAdvanceFromBasics = computed(
  () => Boolean(formState.name?.trim()) && Boolean(formState.type),
);

const stepEnterFromClass = computed(() =>
  direction.value === 1 ? "opacity-0 translate-x-4" : "opacity-0 -translate-x-4",
);
const stepLeaveToClass = computed(() =>
  direction.value === 1 ? "opacity-0 -translate-x-4" : "opacity-0 translate-x-4",
);

function onStepBeforeLeave() {
  if (isMobile.value) return;
  const container = stepContainerRef.value;
  if (!container) return;
  container.style.height = `${container.offsetHeight}px`;
}

function onStepEnter(el: Element) {
  if (isMobile.value) return;
  const container = stepContainerRef.value;
  if (!container) return;
  const target = (el as HTMLElement).scrollHeight;
  requestAnimationFrame(() => {
    container.style.height = `${target}px`;
  });
}

function onStepAfterEnter() {
  const container = stepContainerRef.value;
  if (!container) return;
  container.style.height = "";
}

function goNext() {
  if (step.value === 2 && !canAdvanceFromBasics.value) return;
  if (step.value >= TOTAL_STEPS) return;
  direction.value = 1;
  step.value = (step.value + 1) as 1 | 2 | 3;
}

function goBack() {
  if (step.value <= 1) return;
  direction.value = -1;
  step.value = (step.value - 1) as 1 | 2 | 3;
}

async function skipOnboarding() {
  try {
    await auth.setOnboardingCompleted();
    await router.push({ name: "Dashboard" });
  } catch (error) {
    toast.add({
      title: "Failed to complete onboarding",
      description: "Please try again later.",
      color: "error",
      icon: AppIcons.error,
    });
    console.error(error);
  }
}

/*
  The form is submitted from the last step, but some fields live on the basics step.
  A server error on one of those takes the user back there, where its field shows it.
*/
const BASICS_FIELDS = ["image", "name", "type", "make", "model"];

/*
  Kept across Finish presses: if the vehicle was created but completing onboarding
  failed, pressing Finish again must only retry the onboarding step, not create a
  second vehicle.
*/
const createdVehicleId = ref<string | null>(null);

async function submitVehicle(event: FormSubmitEvent<VehicleCreateInput>) {
  formError.value = null;

  if (!createdVehicleId.value) {
    try {
      createdVehicleId.value = (await createVehicleAsync(event.data)).newVehicleId;
    } catch (error) {
      applyServerError(error, form, formError);
      const field = (error as AxiosError<{ field?: string }>).response?.data?.field;
      if (field && BASICS_FIELDS.includes(field)) {
        direction.value = -1;
        step.value = 2;
      }
      return;
    }
  }

  try {
    await auth.setOnboardingCompleted();
    await router.push(`/vehicles/${createdVehicleId.value}`);
  } catch (error) {
    formError.value = "Your vehicle is saved, but we couldn't finish setting up. Press Finish to try again.";
    console.error(error);
  }
}
</script>

<template>
  <UContainer class="flex h-full min-h-app max-w-xl flex-col">
    <!-- Top bar: [back]  step label  [skip] + progress bar below -->
    <header class="pb-8">
      <div class="flex h-9 items-center gap-2">
        <UButton
          :icon="AppIcons.chevronLeft"
          v-if="step > 1"
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="Back"
          class="-ml-2"
          @click="goBack"
        />
        <div v-else class="size-8" aria-hidden="true" />

        <p
          class="text-muted flex-1 text-center text-[11px] font-medium tracking-[0.14em] uppercase"
        >
          Step {{ step }} of {{ TOTAL_STEPS }} · {{ STEP_LABELS[step] }}
        </p>

        <UButton variant="ghost" class="-mr-2" @click="skipOnboarding"> Skip </UButton>
      </div>

      <UProgress v-model="progressPercent" size="sm" />
    </header>

    <!-- Card: full-bleed on mobile, UCard on desktop -->
    <div>
      <div
        ref="stepContainerRef"
        class="md:transition-height flex flex-1 flex-col md:overflow-hidden md:duration-300 md:ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <UForm ref="form" :schema="vehicleCreateSchema" :state="formState" @submit="submitVehicle">
          <FormError :message="formError" class="mb-4" />
          <Transition
            mode="out-in"
            :enter-from-class="stepEnterFromClass"
            enter-active-class="transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            :leave-to-class="stepLeaveToClass"
            leave-active-class="transition duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
            @before-leave="onStepBeforeLeave"
            @enter="onStepEnter"
            @after-enter="onStepAfterEnter"
          >
            <div :key="step" class="flex flex-1 flex-col">
              <StepPreferences v-if="step === 1" />
              <StepVehicleBasics
                v-model:form-state="formState"
                v-else-if="step === 2"
                :can-create-vehicle="canCreateVehicle"
                :is-loading-user="isLoadingUser"
                :max-vehicles="entitlements?.maxVehicles"
                @skip="skipOnboarding"
              />
              <StepVehicleDetails v-else v-model:form-state="formState" />
            </div>
          </Transition>
        </UForm>
      </div>
    </div>

    <!-- Footer CTAs: sticky on mobile, inline on desktop -->
    <footer
      v-if="step !== 2 || canCreateVehicle || isLoadingUser"
      class="bottom-safe-area mt-auto pt-6 sm:mt-0"
    >
      <div class="flex items-center gap-3 md:justify-end">
        <UButton
          v-if="step > 1"
          color="neutral"
          variant="outline"
          class="flex-1 md:flex-none"
          :size="isMobile ? 'lg' : 'md'"
          @click="goBack"
          :icon="AppIcons.chevronLeft"
          label="Back"
        />

        <UButton
          v-if="step < TOTAL_STEPS"
          class="group flex-1 justify-center md:flex-none"
          :disabled="step === 2 && !canAdvanceFromBasics"
          :trailing-icon="AppIcons.chevronRight"
          @click="goNext"
          :size="isMobile ? 'lg' : 'md'"
          label="Next"
        />

        <UButton
          v-else
          class="flex-1 md:flex-none"
          loading-auto
          :size="isMobile ? 'lg' : 'md'"
          :icon="AppIcons.check"
          data-cy="submit"
          @click="form?.submit()"
          label="Finish"
        />
      </div>
    </footer>
  </UContainer>
</template>
