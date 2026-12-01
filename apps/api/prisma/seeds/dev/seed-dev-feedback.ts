/**
 * Development fixture: feedback reports for the admin triage view.
 *
 * Creates a handful of reporter accounts and one report each, in every status,
 * spread over the last two weeks. Attachments are real files (PNG screenshots
 * drawn with sharp, a PDF, a text log) uploaded through FilesService, so they
 * are encrypted, stored in S3 and get their image variants like a real upload.
 *
 *   pnpm --filter api seed:dev-feedback
 *
 * Safe to re-run: reporters live on @feedback.ridefolio.test, and each run
 * first removes those accounts with their reports and files.
 */
import "reflect-metadata";
import "dotenv/config";

import { ConfigService } from "@nestjs/config";
import type { Queue } from "bullmq";
import sharp from "sharp";
import type { FeedbackStatus } from "prisma/generated/client";

import { createAuth } from "src/auth/auth";
import type { EmailService } from "src/email/email.service";
import { PrismaService } from "src/prisma/prisma.service";
import { S3Service } from "src/media/s3/s3.service";
import { EncryptionService } from "src/media/encryption/encryption.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { ImageProcessingService } from "src/media/image/image-processing.service";
import type { FileAccessService } from "src/media/files/file-access.service";
import { FilesService, type ImageProcessingJobData } from "src/media/files/files.service";
import { AdminFeedbackService } from "src/admin/feedback/admin-feedback.service";

const REPORTER_DOMAIN = "feedback.ridefolio.test";
const PASSWORD = "devpassword123";

/** Swallows outbound mail so seeding never depends on SMTP being up. */
const silentEmailService = {
  sendEmailVerification: async () => {},
  sendPasswordResetEmail: async () => {},
  sendOtpVerificationEmail: async () => {},
  onModuleDestroy: () => {},
} as unknown as EmailService;

type Attachment =
  | { kind: "screenshot"; name: string; title: string; hue: number }
  | { kind: "pdf"; name: string; lines: string[] }
  | { kind: "text"; name: string; content: string };

type Report = { name: string; status: FeedbackStatus; minutesAgo: number; message: string; files?: Attachment[] };

const DAY = 60 * 24;

const REPORTS: Report[] = [
  {
    name: "Mikko Laine",
    status: "PENDING",
    minutesAgo: 12,
    message:
      "Refill form loses the odometer value when I switch to the price field on iPhone. Had to type it three times before it stuck.\n\nSteps: open my Saab 9-3, tap New refill, type 184 220 into odometer, then tap Price. The odometer field goes blank.\n\niPhone 14, Safari, installed to the home screen.",
    files: [
      { kind: "screenshot", name: "IMG_2041.png", title: "New refill", hue: 32 },
      { kind: "screenshot", name: "IMG_2042.png", title: "New refill", hue: 28 },
    ],
  },
  {
    name: "Sara Nieminen",
    status: "PENDING",
    minutesAgo: 125,
    message:
      "Could tyre swaps be their own service type? I log summer and winter changes twice a year and they end up under Other.",
  },
  {
    name: "Ida Rask",
    status: "REVIEWED",
    minutesAgo: 320,
    message: "Upload got stuck at 90% on a 12 MB receipt PDF. Smaller files go through fine.",
    files: [
      {
        kind: "pdf",
        name: "receipt-service.pdf",
        lines: ["Autohuolto Rask Oy", "Service receipt #20931", "Oil and filter change", "Total 189.00 EUR"],
      },
    ],
  },
  {
    name: "Jonas Berg",
    status: "PENDING",
    minutesAgo: 26 * 60,
    message:
      "Consumption shows 0 L/100 km for my motorcycle after a partial refill. Full refills before it look right.\n\nI topped up 6 L at a station with a slow pump, ticked Partial, and the chart now has a zero dip for that week.",
    files: [
      { kind: "screenshot", name: "chart.png", title: "Consumption", hue: 40 },
      { kind: "pdf", name: "receipt-neste.pdf", lines: ["Neste Kamppi", "95 E10  6.02 L", "Total 11.38 EUR"] },
    ],
  },
  { name: "Olli Nurmi", status: "RESOLVED", minutesAgo: 30 * 60, message: 'Typo on the onboarding screen: "vehicel".' },
  {
    name: "Aino Virtanen",
    status: "PENDING",
    minutesAgo: 3 * DAY,
    message:
      "The group invite link opened the login page, and after logging in I landed on the dashboard instead of the invite.",
    files: [
      {
        kind: "text",
        name: "console-log.txt",
        content:
          "[router] navigate /groups/invite/8f2c -> /login (requiresAuth)\n[auth] signed in\n[router] navigate /login -> /dashboard\n",
      },
    ],
  },
  {
    name: "Tom Kessler",
    status: "REVIEWED",
    minutesAgo: 4 * DAY,
    message:
      "Dark mode: the date picker numbers are hard to read on the refill form.\n\nThe selected day is fine but the other days are dark brown on almost black.",
    files: [
      { kind: "screenshot", name: "datepicker-phone.png", title: "Pick a date", hue: 24 },
      { kind: "screenshot", name: "datepicker-laptop.png", title: "Pick a date", hue: 36 },
      { kind: "screenshot", name: "datepicker-zoom.png", title: "Pick a date", hue: 20 },
    ],
  },
  {
    name: "Emma Lind",
    status: "CLOSED",
    minutesAgo: 5 * DAY,
    message: "Can I share only one vehicle with my partner without making a whole group?",
  },
  {
    name: "Lea Holm",
    status: "PENDING",
    minutesAgo: 6 * DAY,
    message: "Exporting a vehicle history to PDF for selling the car would be great.",
  },
  {
    name: "Ville Koski",
    status: "RESOLVED",
    minutesAgo: 6 * DAY + 300,
    message: "Service reminder fired twice for the same oil change.",
  },
  {
    name: "Pekka Salo",
    status: "PENDING",
    minutesAgo: 7 * DAY,
    message:
      'Notes on the lawnmower disappear after I add a todo to the same vehicle.\n\nI had three notes about blade sharpening and oil. Added a todo "buy spark plug" and when I came back the notes tab was empty. Reloading did not bring them back.',
    files: [{ kind: "screenshot", name: "notes-empty.png", title: "Notes", hue: 30 }],
  },
  {
    name: "Kari Mäki",
    status: "CLOSED",
    minutesAgo: 9 * DAY,
    message: "Boat engine hours instead of odometer would make this usable for my boat.",
  },
  {
    name: "Sofia Berg",
    status: "RESOLVED",
    minutesAgo: 12 * DAY,
    message: "Chart tooltip is cut off on small screens.",
    files: [{ kind: "screenshot", name: "tooltip.png", title: "Statistics", hue: 34 }],
  },
  {
    name: "Grace Okafor",
    status: "REVIEWED",
    minutesAgo: 15 * DAY,
    message: "The Groups page loads slowly once a group has six shared vehicles.",
  },
];

function emailFor(name: string) {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, ".");
  return `${slug}@${REPORTER_DOMAIN}`;
}

/** A plain phone-screen mock: app bar, a few cards and a highlighted problem area. */
async function screenshot(title: string, hue: number): Promise<Buffer> {
  const card = (y: number, h: number) =>
    `<rect x="40" y="${y}" width="670" height="${h}" rx="24" fill="#ffffff"/>` +
    `<rect x="72" y="${y + 32}" width="260" height="22" rx="8" fill="hsl(${hue} 18% 82%)"/>` +
    `<rect x="72" y="${y + 74}" width="420" height="18" rx="8" fill="hsl(${hue} 12% 88%)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="1334" viewBox="0 0 750 1334">
    <rect width="750" height="1334" fill="hsl(${hue} 30% 95%)"/>
    <rect width="750" height="150" fill="hsl(${hue} 70% 52%)"/>
    <text x="40" y="105" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="700" fill="#ffffff">${title}</text>
    ${card(200, 150)}${card(380, 150)}${card(560, 260)}${card(850, 150)}
    <rect x="30" y="550" width="690" height="280" rx="30" fill="none" stroke="#d93025" stroke-width="8" stroke-dasharray="24 14"/>
    <rect x="40" y="1180" width="670" height="96" rx="24" fill="hsl(${hue} 70% 52%)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** A one-page PDF with a few lines of Helvetica. Text is kept to ASCII. */
function pdf(lines: string[]): Buffer {
  const text = lines.map((line) => `(${line.replace(/[()\\]/g, "\\$&")}) '`).join(" ");
  const stream = `BT /F1 16 Tf 72 780 Td 24 TL ${text} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function toUpload(file: Attachment): Promise<Express.Multer.File> {
  const [buffer, mimetype] =
    file.kind === "screenshot"
      ? [await screenshot(file.title, file.hue), "image/png"]
      : file.kind === "pdf"
        ? [pdf(file.lines), "application/pdf"]
        : [Buffer.from(file.content), "text/plain"];
  return { fieldname: "files", originalname: file.name, mimetype, size: buffer.length, buffer } as Express.Multer.File;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
    throw new Error("Refusing to run against NODE_ENV=production. Pass --force if you really mean it.");
  }

  console.log("\n🧪 RideFolio dev seeder — feedback reports\n");

  /*
    The media services are built by hand, as tsx emits no decorator metadata for
    Nest's injector. The image queue is a stub that collects the jobs, which are
    then run here the way ImageProcessingProcessor runs them, so the images are
    ready when the seeder exits even if the API isn't running.
  */
  const config = new ConfigService();
  const prisma = new PrismaService();
  const s3 = new S3Service(config);
  const encryption = new EncryptionService(config);
  const imageJobs: ImageProcessingJobData[] = [];
  const queue = {
    add: (_name: string, job: ImageProcessingJobData) => {
      imageJobs.push(job);
      return Promise.resolve();
    },
  };
  const transformer = new FileTransformerService();
  const files = new FilesService(
    prisma,
    s3,
    transformer,
    null as unknown as FileAccessService,
    new ImageProcessingService(),
    encryption,
    queue as unknown as Queue<ImageProcessingJobData>,
  );

  try {
    await prisma.$connect();
    encryption.onModuleInit();
    await s3.onModuleInit();

    const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: "FREE" } });
    if (!freePlan) {
      throw new Error('No "FREE" subscription plan found. Run `pnpm --filter api exec prisma db seed` first.');
    }

    // ------------------------------------------------------------ reset
    const previous = await prisma.user.findMany({
      where: { email: { endsWith: `@${REPORTER_DOMAIN}` } },
      select: { id: true, feedbacks: { select: { id: true } } },
    });
    if (previous.length) {
      // The admin delete, so the reports' files leave S3 the same way they do in the app.
      const adminFeedback = new AdminFeedbackService(prisma, files, transformer);
      const reports = previous.flatMap((user) => user.feedbacks);
      for (const report of reports) await adminFeedback.delete(report.id);
      await prisma.user.deleteMany({ where: { id: { in: previous.map((user) => user.id) } } });
      console.log(`♻️  Removed ${previous.length} earlier reporters and their ${reports.length} reports`);
    }

    // ------------------------------------------------------------ reports
    const auth = createAuth(silentEmailService);
    let fileCount = 0;

    for (const report of REPORTS) {
      const email = emailFor(report.name);
      await auth.api.signUpEmail({ body: { email, password: PASSWORD, name: report.name } });
      const user = await prisma.user.update({
        where: { email },
        data: { emailVerified: true, onboardingCompleted: true },
        select: { id: true },
      });

      const uploads = await Promise.all((report.files ?? []).map(toUpload));
      fileCount += uploads.length;

      await files.withFileUpload(uploads, async ({ tx }) => {
        const feedback = await tx.feedback.create({
          data: {
            userId: user.id,
            message: report.message,
            status: report.status,
            createdAt: new Date(Date.now() - report.minutesAgo * 60_000),
          },
        });
        return { parentType: "FEEDBACK", parentId: feedback.id, accessScope: "ADMIN_ONLY", feedbackId: feedback.id };
      });
      console.log(`   ✅ ${report.status.padEnd(8)} ${report.name} (${uploads.length} files)`);
    }

    // ------------------------------------------------------------ image variants
    for (const job of imageJobs) {
      const asset = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: job.assetId } });
      const original = await prisma.mediaFile.findUniqueOrThrow({ where: { id: job.originalFileId } });
      await files.processAndFinalizeImage(asset, original);
    }

    console.log(`\n🎉 ${REPORTS.length} reports, ${fileCount} attachments (${imageJobs.length} images processed)`);
    console.log(`   Reporters sign in as <name>@${REPORTER_DOMAIN} / ${PASSWORD}\n`);
  } finally {
    await prisma.$disconnect();
  }
}

// Exits explicitly: the S3 and auth clients keep sockets open after the work is done.
main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("\n❌ Feedback seeding failed:", error);
    process.exit(1);
  });
