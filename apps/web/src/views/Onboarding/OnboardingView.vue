<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { ChevronLeft } from "@lucide/vue";

import StepPreferences from "./components/StepPreferences.vue";
import StepVehicleBasics from "./components/StepVehicleBasics.vue";
import StepVehicleDetails from "./components/StepVehicleDetails.vue";

import { useAuth } from "@/lib/authClient.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useVehicleCreate } from "@/lib/queries/vehicles/vehicle-mutations";

import { CreateVehicleSchema, type CreateVehicleSchemaType } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";

const TOTAL_STEPS = 3;
const STEP_LABELS: Record<number, string> = {
  1: "Preferences",
  2: "Your first ride",
  3: "A few details",
};

const router = useRouter();
const auth = useAuth();
const isMobile = useIsMobile();
const { canCreateVehicle, isLoadingUser, entitlements } = useCurrentUser();
const { mutateAsync: createVehicleAsync } = useVehicleCreate();

const step = ref<1 | 2 | 3>(1);
const direction = ref<1 | -1>(1);
const stepContainerRef = ref<HTMLElement | null>(null);

const progressPercent = computed(() => (step.value / TOTAL_STEPS) * 100);

const form = useTemplateRef("form");
const formState = reactive<Partial<CreateVehicleSchemaType>>({
  name: "",
  model: "",
  make: "",
  type: undefined,
  year: null,
  licensePlate: null,
  odometer: null,
  image: undefined,
  odometerType: "KILOMETER",
  fuelType: "GASOLINE",
});

const canAdvanceFromBasics = computed(() => Boolean(formState.name?.trim()) && Boolean(formState.type));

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
    toast.error("Failed to complete onboarding. Please try again.");
    console.error(error);
  }
}

async function submitVehicle(event: FormSubmitEvent<CreateVehicleSchemaType>) {
  try {
    const newVehicle = await createVehicleAsync(event.data);
    await auth.setOnboardingCompleted();
    await router.push(`/vehicles/${newVehicle.newVehicleId}`);
  } catch (error) {
    toast.error("Failed to create vehicle. Please try again.");
    console.error(error);
  }
}
</script>

<template>
  <div class="bg-background min-h-dvh md:flex md:items-center md:justify-center md:p-6">
    <div class="flex min-h-dvh flex-col md:min-h-0 md:w-full md:max-w-xl">
      <!-- Top bar: [back]  step label  [skip] + progress bar below -->
      <header class="px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-4 md:px-0 md:pt-0 md:pb-6">
        <div class="flex h-9 items-center gap-2">
          <UButton
            icon="lucide:chevron-left"
            v-if="step > 1"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Back"
            class="-ml-2"
            @click="goBack"
          />
          <div v-else class="size-8" aria-hidden="true" />

          <p class="text-muted-foreground flex-1 text-center text-[11px] font-medium tracking-[0.14em] uppercase">
            Step {{ step }} of {{ TOTAL_STEPS }} · {{ STEP_LABELS[step] }}
          </p>

          <UButton variant="ghost" class="-mr-2" @click="skipOnboarding"> Skip </UButton>
        </div>

        <UProgress v-model="progressPercent" size="sm" />
      </header>

      <!-- Card: full-bleed on mobile, UCard on desktop -->
      <UCard
        class="flex flex-1 flex-col"
        :ui="{
          root:
            'flex flex-1 flex-col rounded-none border-0 bg-transparent shadow-none ring-0 ' +
            'md:flex-none md:rounded-xl md:border md:border-default md:bg-default md:shadow-sm',
          body: 'flex flex-1 flex-col px-4 py-2 md:px-8 md:py-8',
        }"
      >
        <div
          ref="stepContainerRef"
          class="md:transition-height flex flex-1 flex-col md:overflow-hidden md:duration-300 md:ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          <UForm ref="form" :schema="CreateVehicleSchema" :state="formState" @submit="submitVehicle">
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
      </UCard>

      <!-- Footer CTAs: sticky on mobile, inline on desktop -->
      <footer
        v-if="step !== 2 || canCreateVehicle || isLoadingUser"
        class="bg-background/95 border-border/60 sticky bottom-0 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:static md:border-0 md:bg-transparent md:px-0 md:py-5 md:backdrop-blur-none"
      >
        <div class="flex items-center gap-3 md:justify-end">
          <UButton v-if="step > 1" color="neutral" variant="outline" class="flex-1 md:flex-none" @click="goBack">
            <ChevronLeft class="size-4" />
            Back
          </UButton>

          <UButton
            v-if="step < TOTAL_STEPS"
            class="group flex-1 md:flex-none"
            :disabled="step === 2 && !canAdvanceFromBasics"
            trailing-icon="lucide:chevron-right"
            @click="goNext"
          >
            Continue
          </UButton>

          <UButton
            v-else
            class="flex-1 md:flex-none"
            loading-auto
            trailing-icon="lucide:check"
            data-cy="submit"
            @click="form?.submit()"
          >
            Finish
          </UButton>
        </div>
      </footer>
    </div>
  </div>
</template>
