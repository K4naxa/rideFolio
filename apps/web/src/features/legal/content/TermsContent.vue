<script setup lang="ts">
import { RouterLink } from "vue-router";
import LegalSection from "../components/LegalSection.vue";
</script>

<template>
  <LegalSection id="agreement" title="Agreement to Terms">
    <p>
      By accessing or using RideFolio ("the Service"), you agree to be bound by these Terms of Service ("Terms"). If you
      do not agree to these Terms, you may not use the Service.
    </p>
    <p>
      RideFolio is a vehicle management application that helps you track services, fuel consumption, and vehicle
      history. These Terms govern your use of the application, including all features, content, and services provided.
    </p>
  </LegalSection>

  <LegalSection id="eligibility" title="Eligibility">
    <p>
      You must be at least 16 years old to use RideFolio. By creating an account, you represent that you meet this age
      requirement and that the information you provide is accurate and complete.
    </p>
  </LegalSection>

  <LegalSection id="account" title="Your Account">
    <p>You are responsible for maintaining the security of your account credentials. You agree to:</p>
    <ul>
      <li>Provide a valid email address and keep it up to date</li>
      <li>Use a strong password (minimum 8 characters) and keep it confidential</li>
      <li>Notify us immediately if you suspect unauthorized access to your account</li>
      <li>Not share your account or credentials with others</li>
    </ul>
    <p>
      You are responsible for all activity that occurs under your account. We are not liable for any loss or damage
      arising from unauthorized use of your account.
    </p>
  </LegalSection>

  <LegalSection id="acceptable-use" title="Acceptable Use">
    <p>You agree not to:</p>
    <ul>
      <li>Use the Service for any illegal or unauthorized purpose</li>
      <li>Attempt to gain unauthorized access to the Service, other accounts, or our systems</li>
      <li>Upload malicious files, malware, or content that could harm the Service or other users</li>
      <li>Circumvent rate limits, storage limits, or other technical restrictions</li>
      <li>Use automated tools to scrape, crawl, or extract data from the Service</li>
      <li>Interfere with or disrupt the integrity or performance of the Service</li>
      <li>Impersonate another person or entity</li>
      <li>
        Use the Service to store data unrelated to vehicle management for the purpose of circumventing storage limits
      </li>
    </ul>
    <p>We reserve the right to suspend or terminate accounts that violate these terms, with or without notice.</p>
  </LegalSection>

  <LegalSection id="your-data" title="Your Data & Content">
    <p>RideFolio distinguishes between two categories of data. Each has different ownership and usage rights:</p>

    <h3>5.1 Private Content (You Own Fully)</h3>
    <p>You retain <strong>full and exclusive ownership</strong> of all personal content you submit, including:</p>
    <ul>
      <li>Notes and their contents</li>
      <li>Uploaded files, images, and attachments</li>
      <li>To-do items</li>
      <li>Feedback messages</li>
      <li>Vehicle identification details (VIN, license plate)</li>
    </ul>
    <p>
      This content is <strong>always private to you</strong> (and anyone you explicitly share with via groups). We will
      never access, analyze, sell, share, or use your private content for any purpose other than storing and displaying
      it back to you. Uploaded files are stored in the EU and encrypted at rest (see our
      <RouterLink to="/privacy">Privacy Policy</RouterLink> for details).
    </p>

    <h3>5.2 Anonymized Statistics & Analytics (Licensed to Us)</h3>
    <p>
      By using the Service, you grant us a <strong>perpetual, irrevocable, worldwide, royalty-free license</strong> to
      use <strong>anonymized and aggregated</strong> data derived from your vehicle activity for the purposes of:
    </p>
    <ul>
      <li>Improving the Service and user experience (e.g., smarter service reminders, average cost benchmarks)</li>
      <li>Building aggregated data products, reports, or datasets</li>
      <li>Research, analytics, and business intelligence</li>
      <li>Licensing or selling aggregated datasets to third parties</li>
    </ul>
    <p>This includes data such as:</p>
    <ul>
      <li>Fuel consumption patterns and averages</li>
      <li>Service frequency, types, and cost ranges</li>
      <li>Vehicle make/model usage statistics</li>
      <li>General odometer and mileage patterns</li>
    </ul>
    <p>
      <strong>Important safeguards:</strong> This data is always
      <strong>stripped of personally identifiable information</strong> before any use beyond providing the Service. No
      individual user, vehicle, or account can be identified from anonymized data. We will never sell or share data in a
      form that could be traced back to you.
    </p>

    <h3>5.3 Data Accuracy</h3>
    <p>
      You are responsible for the accuracy of the data you enter. RideFolio stores and calculates values (such as fuel
      consumption and costs) based on the data you provide.
    </p>
  </LegalSection>

  <LegalSection id="groups" title="Groups & Shared Access">
    <p>
      RideFolio allows you to share vehicle data with other users through groups. When you add a vehicle to a group:
    </p>
    <ul>
      <li>Group members can view the shared vehicle's data based on their assigned role</li>
      <li>You remain the owner of your vehicle data at all times</li>
      <li>You can remove a vehicle from a group or leave a group at any time</li>
    </ul>
    <p>
      You are responsible for managing who has access to your data through groups. We are not liable for any
      consequences of sharing data with other users.
    </p>
  </LegalSection>

  <LegalSection id="subscriptions" title="Subscriptions & Payments">
    <p>
      RideFolio may offer free and paid subscription plans. Paid plans are processed through Stripe, a third-party
      payment provider. By subscribing to a paid plan:
    </p>
    <ul>
      <li>You agree to pay the fees associated with your chosen plan</li>
      <li>Subscriptions renew automatically unless canceled before the end of the billing period</li>
      <li>
        You can cancel your subscription at any time; access continues until the end of the current billing period
      </li>
      <li>Refunds are handled on a case-by-case basis at our discretion</li>
    </ul>
    <p>
      We reserve the right to modify pricing with reasonable notice. Existing subscribers will be notified before any
      price changes take effect on their accounts.
    </p>
  </LegalSection>

  <LegalSection id="storage" title="Storage & Limits">
    <p>
      Each subscription plan includes storage and vehicle limits. You are responsible for managing your usage within
      these limits. If you exceed your plan's limits, you may need to upgrade your plan or remove data to continue using
      certain features.
    </p>
    <p>
      We reserve the right to enforce storage limits and may restrict uploads if your account exceeds its allocated
      storage.
    </p>
  </LegalSection>

  <LegalSection id="availability" title="Service Availability">
    <p>
      We strive to keep RideFolio available and reliable, but we do not guarantee uninterrupted or error-free operation.
      The Service may be temporarily unavailable due to:
    </p>
    <ul>
      <li>Scheduled or unscheduled services</li>
      <li>Server or infrastructure issues</li>
      <li>Updates, improvements, or changes to the Service</li>
      <li>Circumstances beyond our reasonable control</li>
    </ul>
    <p>We will make reasonable efforts to notify users of planned downtime when possible.</p>
  </LegalSection>

  <LegalSection id="liability" title="Limitation of Liability">
    <p>
      <strong>The Service is provided "as is" and "as available" without warranties of any kind</strong>, whether
      express or implied, including but not limited to implied warranties of merchantability, fitness for a particular
      purpose, and non-infringement.
    </p>
    <p>To the fullest extent permitted by applicable law:</p>
    <ul>
      <li>
        We are <strong>not liable for any indirect, incidental, special, consequential, or punitive damages</strong>,
        including loss of data, loss of profits, or loss of business opportunities, arising from your use of or
        inability to use the Service
      </li>
      <li>
        Our total aggregate liability for any claims arising from the Service shall not exceed the amount you have paid
        us in the <strong>twelve (12) months</strong> preceding the claim, or <strong>50 EUR</strong>, whichever is
        greater
      </li>
      <li>
        We are not responsible for decisions you make based on data displayed in the Service, including but not limited
        to vehicle service decisions, cost calculations, or scheduling
      </li>
      <li>
        We do not guarantee the accuracy of computed values (such as fuel consumption averages or cost totals), as these
        depend entirely on the data you provide
      </li>
    </ul>
    <p>
      This limitation applies regardless of the legal theory on which the claim is based, whether in contract, tort,
      negligence, strict liability, or otherwise.
    </p>
  </LegalSection>

  <LegalSection id="indemnification" title="Indemnification">
    <p>
      You agree to indemnify and hold harmless RideFolio, its operators, and affiliates from any claims, damages,
      losses, or expenses (including reasonable legal fees) arising from:
    </p>
    <ul>
      <li>Your use of the Service</li>
      <li>Your violation of these Terms</li>
      <li>Your violation of any applicable laws or regulations</li>
      <li>Content or data you submit to the Service</li>
    </ul>
  </LegalSection>

  <LegalSection id="intellectual-property" title="Intellectual Property">
    <p>
      The RideFolio application, including its design, code, logos, and documentation, is our intellectual property and
      is protected by applicable laws. You may not copy, modify, distribute, or create derivative works based on the
      Service without our prior written consent.
    </p>
    <p>
      As stated in Section 5, you retain ownership of your data. We claim no intellectual property rights over the
      content you submit.
    </p>
  </LegalSection>

  <LegalSection id="termination" title="Account Termination">
    <p>
      <strong>By you:</strong> You may delete your account at any time through the settings page. Account deletion is
      permanent and removes all associated data, including vehicles, logs, files, and group memberships.
    </p>
    <p>
      <strong>By us:</strong> We may suspend or terminate your account if you violate these Terms, engage in abusive
      behavior, or if required by law. Where possible, we will provide notice and an opportunity to export your data
      before termination.
    </p>
  </LegalSection>

  <LegalSection id="changes" title="Changes to These Terms">
    <p>
      We may update these Terms from time to time. When we make significant changes, we will update the "Last updated"
      date at the top of this page and, where practical, notify you via the application or email. Continued use of the
      Service after changes take effect constitutes acceptance of the revised Terms.
    </p>
  </LegalSection>

  <LegalSection id="governing-law" title="Governing Law">
    <p>
      These Terms are governed by and construed in accordance with the laws of Finland. Any disputes arising from these
      Terms or the Service shall be resolved in the courts of Finland.
    </p>
  </LegalSection>

  <LegalSection id="severability" title="Severability">
    <p>
      If any provision of these Terms is found to be unenforceable or invalid, that provision will be limited or
      eliminated to the minimum extent necessary, and the remaining provisions will remain in full force and effect.
    </p>
  </LegalSection>

  <LegalSection id="contact" title="Contact">
    <p>
      If you have questions about these Terms, please contact us through the in-app feedback feature or by email at
      <a href="mailto:support@ridefolio.app">support@ridefolio.app</a>.
    </p>
  </LegalSection>
</template>
