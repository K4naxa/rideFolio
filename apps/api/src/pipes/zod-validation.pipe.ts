import {
  ArgumentMetadata,
  BadRequestException,
  Logger,
  PipeTransform,
} from "@nestjs/common";
import { ZodError, ZodType } from "zod";

export class ZodValidationPipe implements PipeTransform {
  private readonly logger = new Logger(ZodValidationPipe.name);

  constructor(private schema: ZodType) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    try {
      return this.schema.parse(value);
    } catch (error) {
      if (error instanceof ZodError) {
        const flatErrors = error.flatten().fieldErrors;
        const issuesSummary = error.issues
          .map((i) => `  → ${i.path.join(".")} (${i.code}): ${i.message}`)
          .join("\n");

        this.logger.error(
          `Zod validation failed on "${metadata.type}" (${this.schema.description ?? "unnamed schema"}):\n` +
            `  Received value: ${JSON.stringify(value)}\n` +
            `  Issues:\n${issuesSummary}`,
        );

        throw new BadRequestException({
          statusCode: 400,
          message: "Validation failed",
          errors: flatErrors,
        });
      }

      this.logger.error(
        `Unexpected error during validation: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
