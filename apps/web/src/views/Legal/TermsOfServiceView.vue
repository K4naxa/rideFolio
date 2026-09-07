<script setup lang="ts">
import { RouterLink } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";
</script>

<template>
  <main class="bg-default flex min-h-svh items-start justify-center">
    <UContainer class="w-full max-w-3xl">
      <div class="mb-8">
        <UButton
          to="/login"
          color="neutral"
          variant="link"
          :icon="AppIcons.chevronLeft"
          class="mb-2"
          label="Back to login"
        />
        <h1 class="text-default text-3xl font-bold tracking-tight">Terms of Service</h1>
        <p class="text-muted mt-2 text-sm">Last updated: March 29, 2026</p>
      </div>

      <div
        class="prose prose-neutral dark:prose-invert text-default/90 max-w-none space-y-8 text-sm leading-relaxed"
      >
        <!-- Introduction -->
        <section>
          <h2 class="text-default text-lg font-semibold">1. Agreement to Terms</h2>
          <p>
            By accessing or using RideFolio ("the Service"), you agree to be bound by these Terms of
            Service ("Terms"). If you do not agree to these Terms, you may not use the Service.
          </p>
          <p>
            RideFolio is a vehicle management application that helps you track maintenance, fuel
            consumption, and vehicle history. These Terms govern your use of the application,
            including all features, content, and services provided.
          </p>
        </section>

        <!-- Eligibility -->
        <section>
          <h2 class="text-default text-lg font-semibold">2. Eligibility</h2>
          <p>
            You must be at least 16 years old to use RideFolio. By creating an account, you
            represent that you meet this age requirement and that the information you provide is
            accurate and complete.
          </p>
        </section>

        <!-- Account -->
        <section>
          <h2 class="text-default text-lg font-semibold">3. Your Account</h2>
          <p>
            You are responsible for maintaining the security of your account credentials. You agree
            to:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Provide a valid email address and keep it up to date</li>
            <li>Use a strong password (minimum 8 characters) and keep it confidential</li>
            <li>Notify us immediately if you suspect unauthorized access to your account</li>
            <li>Not share your account or credentials with others</li>
          </ul>
          <p class="mt-2">
            You are responsible for all activity that occurs under your account. We are not liable
            for any loss or damage arising from unauthorized use of your account.
          </p>
        </section>

        <!-- Acceptable Use -->
        <section>
          <h2 class="text-default text-lg font-semibold">4. Acceptable Use</h2>
          <p>You agree not to:</p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Use the Service for any illegal or unauthorized purpose</li>
            <li>
              Attempt to gain unauthorized access to the Service, other accounts, or our systems
            </li>
            <li>
              Upload malicious files, malware, or content that could harm the Service or other users
            </li>
            <li>Circumvent rate limits, storage limits, or other technical restrictions</li>
            <li>Use automated tools to scrape, crawl, or extract data from the Service</li>
            <li>Interfere with or disrupt the integrity or performance of the Service</li>
            <li>Impersonate another person or entity</li>
            <li>
              Use the Service to store data unrelated to vehicle management for the purpose of
              circumventing storage limits
            </li>
          </ul>
          <p class="mt-2">
            We reserve the right to suspend or terminate accounts that violate these terms, with or
            without notice.
          </p>
        </section>

        <!-- Your Data -->
        <section>
          <h2 class="text-default text-lg font-semibold">5. Your Data & Content</h2>
          <p>
            RideFolio distinguishes between two categories of data. Each has different ownership and
            usage rights:
          </p>

          <h3 class="text-default mt-4 text-base font-medium">
            5.1 Private Content (You Own Fully)
          </h3>
          <p>
            You retain <strong>full and exclusive ownership</strong> of all personal content you
            submit, including:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Notes and their contents</li>
            <li>Uploaded files, images, and attachments</li>
            <li>To-do items</li>
            <li>Feedback messages</li>
            <li>Vehicle identification details (VIN, license plate)</li>
          </ul>
          <p class="mt-2">
            This content is <strong>always private to you</strong> (and anyone you explicitly share
            with via groups). We will never access, analyze, sell, share, or use your private
            content for any purpose other than storing and displaying it back to you. All uploaded
            files are encrypted at rest (see our
            <RouterLink
              to="/privacy"
              class="text-primary hover:text-primary/80 underline underline-offset-4"
              >Privacy Policy</RouterLink
            >
            for details).
          </p>

          <h3 class="text-default mt-4 text-base font-medium">
            5.2 Anonymized Statistics & Analytics (Licensed to Us)
          </h3>
          <p>
            By using the Service, you grant us a
            <strong>perpetual, irrevocable, worldwide, royalty-free license</strong> to use
            <strong>anonymized and aggregated</strong> data derived from your vehicle activity for
            the purposes of:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>
              Improving the Service and user experience (e.g., smarter maintenance reminders,
              average cost benchmarks)
            </li>
            <li>Building aggregated data products, reports, or datasets</li>
            <li>Research, analytics, and business intelligence</li>
            <li>Licensing or selling aggregated datasets to third parties</li>
          </ul>
          <p class="mt-2">This includes data such as:</p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Fuel consumption patterns and averages</li>
            <li>Maintenance frequency, types, and cost ranges</li>
            <li>Vehicle make/model usage statistics</li>
            <li>General odometer and mileage patterns</li>
          </ul>
          <p class="mt-3">
            <strong>Important safeguards:</strong> This data is always
            <strong>stripped of personally identifiable information</strong> before any use beyond
            providing the Service. No individual user, vehicle, or account can be identified from
            anonymized data. We will never sell or share data in a form that could be traced back to
            you.
          </p>

          <h3 class="text-default mt-4 text-base font-medium">5.3 Data Accuracy</h3>
          <p>
            You are responsible for the accuracy of the data you enter. RideFolio stores and
            calculates values (such as fuel consumption and costs) based on the data you provide.
          </p>
        </section>

        <!-- Groups & Sharing -->
        <section>
          <h2 class="text-default text-lg font-semibold">6. Groups & Shared Access</h2>
          <p>
            RideFolio allows you to share vehicle data with other users through groups. When you add
            a vehicle to a group:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Group members can view the shared vehicle's data based on their assigned role</li>
            <li>You remain the owner of your vehicle data at all times</li>
            <li>You can remove a vehicle from a group or leave a group at any time</li>
          </ul>
          <p class="mt-2">
            You are responsible for managing who has access to your data through groups. We are not
            liable for any consequences of sharing data with other users.
          </p>
        </section>

        <!-- Subscriptions -->
        <section>
          <h2 class="text-default text-lg font-semibold">7. Subscriptions & Payments</h2>
          <p>
            RideFolio may offer free and paid subscription plans. Paid plans are processed through
            Stripe, a third-party payment provider. By subscribing to a paid plan:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>You agree to pay the fees associated with your chosen plan</li>
            <li>
              Subscriptions renew automatically unless canceled before the end of the billing period
            </li>
            <li>
              You can cancel your subscription at any time; access continues until the end of the
              current billing period
            </li>
            <li>Refunds are handled on a case-by-case basis at our discretion</li>
          </ul>
          <p class="mt-2">
            We reserve the right to modify pricing with reasonable notice. Existing subscribers will
            be notified before any price changes take effect on their accounts.
          </p>
        </section>

        <!-- Storage Limits -->
        <section>
          <h2 class="text-default text-lg font-semibold">8. Storage & Limits</h2>
          <p>
            Each subscription plan includes storage and vehicle limits. You are responsible for
            managing your usage within these limits. If you exceed your plan's limits, you may need
            to upgrade your plan or remove data to continue using certain features.
          </p>
          <p>
            We reserve the right to enforce storage limits and may restrict uploads if your account
            exceeds its allocated storage.
          </p>
        </section>

        <!-- Service Availability -->
        <section>
          <h2 class="text-default text-lg font-semibold">9. Service Availability</h2>
          <p>
            We strive to keep RideFolio available and reliable, but we do not guarantee
            uninterrupted or error-free operation. The Service may be temporarily unavailable due
            to:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Scheduled or unscheduled maintenance</li>
            <li>Server or infrastructure issues</li>
            <li>Updates, improvements, or changes to the Service</li>
            <li>Circumstances beyond our reasonable control</li>
          </ul>
          <p class="mt-2">
            We will make reasonable efforts to notify users of planned downtime when possible.
          </p>
        </section>

        <!-- Limitation of Liability -->
        <section>
          <h2 class="text-default text-lg font-semibold">10. Limitation of Liability</h2>
          <p>
            <strong
              >The Service is provided "as is" and "as available" without warranties of any
              kind</strong
            >, whether express or implied, including but not limited to implied warranties of
            merchantability, fitness for a particular purpose, and non-infringement.
          </p>
          <p>To the fullest extent permitted by applicable law:</p>
          <ul class="list-disc space-y-1 pl-6">
            <li>
              We are
              <strong
                >not liable for any indirect, incidental, special, consequential, or punitive
                damages</strong
              >, including loss of data, loss of profits, or loss of business opportunities, arising
              from your use of or inability to use the Service
            </li>
            <li>
              Our total aggregate liability for any claims arising from the Service shall not exceed
              the amount you have paid us in the <strong>twelve (12) months</strong> preceding the
              claim, or <strong>50 EUR</strong>, whichever is greater
            </li>
            <li>
              We are not responsible for decisions you make based on data displayed in the Service,
              including but not limited to vehicle maintenance decisions, cost calculations, or
              scheduling
            </li>
            <li>
              We do not guarantee the accuracy of computed values (such as fuel consumption averages
              or cost totals), as these depend entirely on the data you provide
            </li>
          </ul>
          <p class="mt-2">
            This limitation applies regardless of the legal theory on which the claim is based,
            whether in contract, tort, negligence, strict liability, or otherwise.
          </p>
        </section>

        <!-- Indemnification -->
        <section>
          <h2 class="text-default text-lg font-semibold">11. Indemnification</h2>
          <p>
            You agree to indemnify and hold harmless RideFolio, its operators, and affiliates from
            any claims, damages, losses, or expenses (including reasonable legal fees) arising from:
          </p>
          <ul class="list-disc space-y-1 pl-6">
            <li>Your use of the Service</li>
            <li>Your violation of these Terms</li>
            <li>Your violation of any applicable laws or regulations</li>
            <li>Content or data you submit to the Service</li>
          </ul>
        </section>

        <!-- Intellectual Property -->
        <section>
          <h2 class="text-default text-lg font-semibold">12. Intellectual Property</h2>
          <p>
            The RideFolio application, including its design, code, logos, and documentation, is our
            intellectual property and is protected by applicable laws. You may not copy, modify,
            distribute, or create derivative works based on the Service without our prior written
            consent.
          </p>
          <p>
            As stated in Section 5, you retain ownership of your data. We claim no intellectual
            property rights over the content you submit.
          </p>
        </section>

        <!-- Account Termination -->
        <section>
          <h2 class="text-default text-lg font-semibold">13. Account Termination</h2>
          <p>
            <strong>By you:</strong> You may delete your account at any time through the settings
            page. Account deletion is permanent and removes all associated data, including vehicles,
            logs, files, and group memberships.
          </p>
          <p class="mt-2">
            <strong>By us:</strong> We may suspend or terminate your account if you violate these
            Terms, engage in abusive behavior, or if required by law. Where possible, we will
            provide notice and an opportunity to export your data before termination.
          </p>
        </section>

        <!-- Modifications -->
        <section>
          <h2 class="text-default text-lg font-semibold">14. Changes to These Terms</h2>
          <p>
            We may update these Terms from time to time. When we make significant changes, we will
            update the "Last updated" date at the top of this page and, where practical, notify you
            via the application or email. Continued use of the Service after changes take effect
            constitutes acceptance of the revised Terms.
          </p>
        </section>

        <!-- Governing Law -->
        <section>
          <h2 class="text-default text-lg font-semibold">15. Governing Law</h2>
          <p>
            These Terms are governed by and construed in accordance with the laws of Finland. Any
            disputes arising from these Terms or the Service shall be resolved in the courts of
            Finland.
          </p>
        </section>

        <!-- Severability -->
        <section>
          <h2 class="text-default text-lg font-semibold">16. Severability</h2>
          <p>
            If any provision of these Terms is found to be unenforceable or invalid, that provision
            will be limited or eliminated to the minimum extent necessary, and the remaining
            provisions will remain in full force and effect.
          </p>
        </section>

        <!-- Contact -->
        <section>
          <h2 class="text-default text-lg font-semibold">17. Contact</h2>
          <p>
            If you have questions about these Terms, please contact us through the in-app feedback
            feature or by email at
            <a
              href="mailto:support@ridefolio.app"
              class="text-primary hover:text-primary/80 underline underline-offset-4"
              >support@ridefolio.app</a
            >.
          </p>
        </section>
      </div>

      <div class="border-default mt-12 border-t py-4 text-center">
        <p class="text-muted text-xs">
          See also:
          <RouterLink
            to="/privacy"
            class="text-primary hover:text-primary/80 underline underline-offset-4"
            >Privacy Policy</RouterLink
          >
        </p>
      </div>
    </UContainer>
  </main>
</template>
