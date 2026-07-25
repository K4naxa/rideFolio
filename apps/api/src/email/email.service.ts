import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailTemplateService } from "src/email/emailTemplate.service";
import { createTransport, Transporter } from "nodemailer";

@Injectable()
export class EmailService implements OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter;
  private readonly fromAddress: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly emailTemplates: EmailTemplateService,
  ) {
    const host = this.configService.getOrThrow<string>("SMTP_HOST");
    const port = Number(this.configService.getOrThrow<string>("SMTP_PORT"));
    const user = this.configService.get<string>("SMTP_USER");
    const pass = this.configService.get<string>("SMTP_PASS");
    const secure = this.configService.get<string>("SMTP_SECURE") === "true";

    this.transporter = createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
      pool: true,
    });

    const fromEmail = this.configService.getOrThrow<string>("MAIL_FROM_EMAIL");
    const fromName =
      this.configService.get<string>("MAIL_FROM_NAME") ?? "RideFolio";
    this.fromAddress = `"${fromName}" <${fromEmail}>`;
  }

  onModuleDestroy() {
    this.transporter.close();
  }

  async sendEmailVerification({
    userEmail,
    url,
  }: {
    userEmail: string;
    url: string;
  }) {
    try {
      await this.sendEmail({
        to: userEmail,
        subject: "Verify your email",
        html: this.emailTemplates.getVerificationEmail(url),
        text: `Please verify your email by clicking the link below:\n\n${url}\n\nIf you did not request this email, please ignore it.`,
      });
      this.logger.log(`Sent email verification to ${userEmail}`);
    } catch (error) {
      this.logger.error(
        `Failed to send email verification to ${userEmail}`,
        error,
      );
      throw new Error("Failed to send email verification", { cause: error });
    }
  }

  async sendPasswordResetEmail({
    userEmail,
    url,
  }: {
    userEmail: string;
    url: string;
  }) {
    try {
      await this.sendEmail({
        to: userEmail,
        subject: "Reset your password",
        html: this.emailTemplates.getPasswordResetEmail(url),
        text: `Please reset your password by clicking the link below:\n\n${url}\n\n`,
      });
      this.logger.log(`Sent password reset email to ${userEmail}`);
    } catch (error) {
      this.logger.error(
        `Failed to send password reset email to ${userEmail}`,
        error,
      );
      throw new Error("Failed to send password reset email to" + userEmail, {
        cause: error,
      });
    }
  }

  async sendOtpVerificationEmail({
    userEmail,
    otp,
  }: {
    userEmail: string;
    otp: string;
  }) {
    try {
      await this.sendEmail({
        to: userEmail,
        subject: "Your RideFolio verification code",
        html: this.emailTemplates.getOtpVerificationEmail(otp),
        text: `Your RideFolio verification code is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`,
      });
      this.logger.log(`Sent OTP verification email to ${userEmail}`);
    } catch (error) {
      this.logger.error(
        `Failed to send OTP verification email to ${userEmail}`,
        error,
      );
      throw new Error("Failed to send OTP verification email", {
        cause: error,
      });
    }
  }

  private async sendEmail({
    to,
    subject,
    html,
    text,
  }: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }) {
    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject,
      html,
      text,
    });
  }
}
