<script setup lang="ts">
import { RouterLink } from "vue-router";
import LegalSection from "../components/LegalSection.vue";
</script>

<template>
  <LegalSection id="introduction" title="Introduction">
    <p>
      RideFolio ("we", "us", "our") is a vehicle management application that helps you track services, fuel consumption,
      and vehicle history. We are committed to protecting your privacy and handling your data with care and
      transparency.
    </p>
    <p>
      This Privacy Policy explains what data we collect, how we use it, how we protect it, and what rights you have. By
      using RideFolio, you agree to the practices described in this policy.
    </p>
  </LegalSection>

  <LegalSection id="data-we-collect" title="Data We Collect">
    <h3>2.1 Account Information</h3>
    <p>When you create an account, we collect:</p>
    <ul>
      <li><strong>Email address</strong> — used for authentication, email verification, and account recovery</li>
      <li><strong>Name</strong> — used for display within the application</li>
      <li><strong>Password</strong> — securely hashed, never stored in plain text</li>
      <li><strong>Profile image</strong> — optional, if you choose to upload one</li>
    </ul>

    <h3>2.2 Vehicle Data</h3>
    <p>For each vehicle you add, we store:</p>
    <ul>
      <li>Vehicle name, make, model, and year</li>
      <li>Fuel type (gasoline, diesel, hybrid)</li>
      <li>Odometer readings (kilometers, miles, or hours)</li>
      <li>VIN (Vehicle Identification Number) — optional</li>
      <li>License plate number — optional</li>
      <li>Vehicle image — optional</li>
    </ul>

    <h3>2.3 Activity Logs</h3>
    <p>When you log vehicle activities, we store:</p>
    <ul>
      <li>
        <strong>Fuel refill logs</strong> — date, odometer reading, fuel amount, price per unit, total cost, and
        optional notes
      </li>
      <li>
        <strong>Service records</strong> — date, odometer reading, service provider, cost, parts information,
        description, and optional images
      </li>
      <li><strong>To-do items</strong> — title, description, due date, due odometer reading, and completion status</li>
      <li><strong>Notes</strong> — title, content, and pinned status</li>
    </ul>

    <h3>2.4 Groups & Collaboration</h3>
    <p>
      If you use group features, we store group membership, roles, shared vehicle associations, and group invitations
      (including sender and recipient information).
    </p>

    <h3>2.5 Files & Images</h3>
    <p>
      When you upload files or images (such as service photos or feedback attachments), we store the file along with
      metadata including filename, file type, dimensions, and file size. Files are stored in Cloudflare R2 object
      storage in the EU and are encrypted at rest (see Section 4).
    </p>

    <h3>2.6 Preferences</h3>
    <p>We store your chosen preferences including:</p>
    <ul>
      <li>Volume unit (liters or gallons)</li>
      <li>Distance and consumption units</li>
      <li>Currency preference</li>
    </ul>

    <h3>2.7 Session & Security Data</h3>
    <p>
      When you sign in, we create a session and may collect your <strong>IP address</strong> and
      <strong>browser user agent</strong> for security purposes, such as detecting unauthorized access. Session data is
      stored in our database and is automatically removed when you sign out or when it expires.
    </p>

    <h3>2.8 Feedback</h3>
    <p>
      If you submit feedback through the app, we store your message (up to 5,000 characters) and any attached files (up
      to 5 files, max 5 MB each). Feedback is linked to your user account so we can follow up if needed.
    </p>

    <h3>2.9 Usage Analytics</h3>
    <p>We collect anonymous usage data to understand how the application is used and to improve it. This includes:</p>
    <ul>
      <li>Pages visited and features used (e.g., which sections you navigate to)</li>
      <li>General interaction patterns (e.g., button clicks, form submissions)</li>
      <li>Device type, browser, and screen size</li>
      <li>Approximate geographic region (country level, derived from IP)</li>
      <li>Session duration and frequency of use</li>
    </ul>
    <p>
      This data is collected through a combination of <strong>self-hosted analytics</strong> on our own infrastructure
      and <strong>third-party operational tools</strong> (see Section 5 for the full list). Analytics data is used
      solely to improve the Service — for example, identifying which features are most valuable and where users
      encounter friction. We do not use advertising networks or sell analytics data.
    </p>
    <p>
      Usage analytics <strong>never</strong> access the content of your notes, files, images, or other private data. We
      track what features are used, not what you put in them.
    </p>
  </LegalSection>

  <LegalSection id="how-we-use-data" title="How We Use Your Data">
    <p>We use your data exclusively to:</p>
    <ul>
      <li><strong>Provide the service</strong> — display your vehicles, logs, notes, and history</li>
      <li>
        <strong>Calculate statistics</strong> — fuel consumption, costs, and service tracking, all computed from data
        you provide
      </li>
      <li><strong>Authenticate you</strong> — verify your identity via email and password</li>
      <li>
        <strong>Send transactional emails</strong> — email verification codes and account-related notifications only
      </li>
      <li><strong>Manage subscriptions</strong> — process payments and enforce storage limits based on your plan</li>
      <li><strong>Improve the service</strong> — analyze feedback you voluntarily submit</li>
      <li><strong>Enforce security</strong> — rate limiting, session management, and detecting unauthorized access</li>
    </ul>
    <p>
      <strong>
        We do not use your data for advertising or profiling. We do not sell your personal data to third parties.
      </strong>
    </p>

    <h3>3.1 Private Content vs. Anonymized Statistics</h3>
    <p>We draw a clear line between two types of data:</p>
    <div class="legal-compare">
      <div>
        <p class="legal-compare-title">Always private — never shared or sold</p>
        <ul>
          <li>Notes and their contents</li>
          <li>Uploaded files, images, and attachments</li>
          <li>To-do items</li>
          <li>Feedback messages</li>
          <li>Vehicle identification details (VIN, license plate)</li>
          <li>Account information (email, name, password)</li>
        </ul>
      </div>
      <div>
        <p class="legal-compare-title">Anonymized statistics — may be used in aggregate</p>
        <ul>
          <li>Fuel consumption patterns and averages</li>
          <li>Service frequency, types, and cost ranges</li>
          <li>Vehicle make/model usage statistics</li>
          <li>General odometer and mileage patterns</li>
        </ul>
      </div>
    </div>
    <p>
      We may use anonymized and aggregated statistics —
      <strong>stripped of all personally identifiable information</strong> — to improve the Service, generate
      benchmarks, conduct research, or create aggregated datasets. This data can never be traced back to you or your
      account. See our <RouterLink to="/terms">Terms of Service</RouterLink> (Section 5.2) for the full license terms.
    </p>
  </LegalSection>

  <LegalSection id="security" title="Data Security">
    <p>We take the security of your data seriously. Here is how we protect it:</p>

    <h3>4.1 File Storage</h3>
    <p>
      Uploaded files (images, attachments) are stored in <strong>Cloudflare R2</strong> object storage located in the
      European Union. Cloudflare encrypts all stored files at rest.
    </p>

    <h3>4.2 Password Security</h3>
    <p>
      Your password is securely hashed before storage. We never store passwords in plain text. Password changes
      automatically revoke all existing sessions for your protection.
    </p>

    <h3>4.3 Transport Security</h3>
    <p>
      All communication between your browser and our servers is encrypted using <strong>TLS (HTTPS)</strong>. Data in
      transit cannot be intercepted or read by third parties.
    </p>

    <h3>4.4 Access Controls</h3>
    <ul>
      <li>Email verification is required before account activation</li>
      <li>Rate limiting (60 requests per minute) protects against brute-force attacks</li>
      <li>Session tokens are unique and expire automatically</li>
      <li>Input validation on all API endpoints prevents injection attacks</li>
      <li>CORS policies restrict which origins can communicate with our API</li>
    </ul>
  </LegalSection>

  <LegalSection id="third-parties" title="Third-Party Services">
    <p>We use a limited number of third-party services to operate RideFolio:</p>
    <dl class="legal-dl">
      <div>
        <dt>Brevo <span>Email</span></dt>
        <dd>
          We use Brevo (formerly Sendinblue) to send transactional emails such as verification codes. Brevo processes
          your email address for delivery purposes only. We do not use Brevo for marketing emails.
        </dd>
      </div>
      <div>
        <dt>Stripe <span>Payments</span></dt>
        <dd>
          If you subscribe to a paid plan, Stripe handles payment processing. Stripe receives your payment details
          directly — we never see or store your full card number. Stripe's privacy policy governs their handling of your
          payment data.
        </dd>
      </div>
      <div>
        <dt>Hetzner <span>Hosting</span></dt>
        <dd>Our application and database are hosted on Hetzner infrastructure located in Europe.</dd>
      </div>
      <div>
        <dt>Cloudflare <span>DNS, protection & file storage</span></dt>
        <dd>
          We use Cloudflare for DNS management and DDoS protection. Cloudflare may process connection metadata (IP
          address, request headers) as part of routing traffic to our servers. Uploaded files are stored in Cloudflare
          R2 object storage in the EU and are encrypted at rest by Cloudflare (see Section 4.1).
        </dd>
      </div>
      <div>
        <dt>Better Stack <span>Logging & monitoring</span></dt>
        <dd>
          We use Better Stack for application logging, uptime monitoring, and error tracking. Better Stack may receive
          server-side request data such as IP addresses, request paths, error details, and performance metrics. This
          data is used for operational reliability and debugging — not for advertising or user profiling.
        </dd>
      </div>
    </dl>
    <p>
      We do not use advertising networks, behavioral tracking scripts, or data brokers. Our third-party services are
      limited to operational needs (email delivery, payments, hosting, and monitoring) — none are used to profile you or
      serve ads.
    </p>
  </LegalSection>

  <LegalSection id="retention" title="Data Retention">
    <p>We retain your data for as long as your account is active. Specifically:</p>
    <ul>
      <li><strong>Account data</strong> — retained until you delete your account</li>
      <li>
        <strong>Vehicle data, logs, and notes</strong> — retained until you delete them individually or delete your
        account
      </li>
      <li><strong>Uploaded files</strong> — retained until you delete the associated record or your account</li>
      <li><strong>Session data</strong> — automatically expires and is removed; cleared immediately on sign-out</li>
      <li>
        <strong>Feedback</strong> — retained until resolved and deleted by our team, or until you delete your account
      </li>
    </ul>
  </LegalSection>

  <LegalSection id="your-rights" title="Your Rights">
    <p>You have the following rights regarding your data:</p>
    <ul>
      <li><strong>Access</strong> — you can view all your data within the application at any time</li>
      <li><strong>Correction</strong> — you can edit your profile, vehicles, and all log entries directly</li>
      <li>
        <strong>Deletion</strong> — you can delete individual records or permanently delete your entire account from the
        settings page. Account deletion removes all associated data including vehicles, logs, files, groups, and
        sessions
      </li>
      <li>
        <strong>Portability</strong> — we are working on a data export feature. In the meantime, you may contact us to
        request a copy of your data
      </li>
    </ul>
  </LegalSection>

  <LegalSection id="cookies" title="Cookies">
    <p>RideFolio uses <strong>essential cookies</strong> required for the Service to function. These include:</p>
    <ul>
      <li><strong>Session cookie</strong> — keeps you signed in</li>
      <li><strong>Analytics cookie</strong> — anonymous identifier for usage analytics (no personal data)</li>
    </ul>
    <p>We do not use advertising cookies, cross-site tracking cookies, or any cookies from third-party ad networks.</p>
  </LegalSection>

  <LegalSection id="children" title="Children's Privacy">
    <p>
      RideFolio is not intended for use by children under the age of 16. We do not knowingly collect personal data from
      children. If you believe a child has provided us with personal data, please contact us and we will promptly delete
      it.
    </p>
  </LegalSection>

  <LegalSection id="changes" title="Changes to This Policy">
    <p>
      We may update this Privacy Policy from time to time. When we make significant changes, we will update the "Last
      updated" date at the top of this page. We encourage you to review this policy periodically.
    </p>
  </LegalSection>

  <LegalSection id="contact" title="Contact">
    <p>
      If you have questions about this Privacy Policy or want to exercise your data rights, please contact us through
      the in-app feedback feature or by email at <a href="mailto:privacy@ridefolio.app">privacy@ridefolio.app</a>.
    </p>
  </LegalSection>
</template>
